// Pictures of the platform's look: photos, covers, backgrounds, logos. Kept apart from ملف الإنجاز files (attachments):
// only real PNG/JPEG/WebP within the limits are stored, and each is readable only by whom its purpose allows.
import { randomUUID } from "node:crypto";
import { auditWith, type AuditContext } from "./audit.js";
import { supabaseAdmin, type Actor } from "./auth.js";
import { sql, type Sql } from "./db.js";
import { ensureBucket } from "./documents.js";
import { env } from "./env.js";
import { ApiError, notFound } from "./errors.js";
import { isUuid } from "./parse.js";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_SIDE = 6000;
/** A user replaces her pictures rather than collecting them. */
const MAX_IMAGES_PER_USER = 60;

export const OWN_PURPOSES = ["avatar", "cover", "background", "school"] as const;
export const PLATFORM_PURPOSES = ["logo", "occasion", "library"] as const;
export type ImagePurpose = (typeof OWN_PURPOSES)[number] | (typeof PLATFORM_PURPOSES)[number];
type Sniffed = { mime: "image/png" | "image/jpeg" | "image/webp"; ext: string; width: number; height: number };

/** What the bytes really are (the name and the client's type are never trusted), with the picture's size. Null: not a picture we take. */
export function sniffImage(data: Buffer): Sniffed | null {
  if (data.length > 32 && data.readUInt32BE(0) === 0x89504e47 && data.toString("latin1", 12, 16) === "IHDR") {
    return { mime: "image/png", ext: ".png", width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data.length > 32 && data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") {
    const format = data.toString("latin1", 12, 16);
    const size = format === "VP8X" ? { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 }
      : format === "VP8L" ? { width: (data.readUInt32LE(21) & 0x3fff) + 1, height: ((data.readUInt32LE(21) >> 14) & 0x3fff) + 1 }
      : format === "VP8 " ? { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff } : null;
    return size && { mime: "image/webp", ext: ".webp", ...size };
  }
  if (data.length > 4 && data[0] === 0xff && data[1] === 0xd8) {
    // Walk the segments to the frame header (SOF0–SOF15, except the tables C4, C8 and CC).
    for (let at = 2; at + 9 < data.length;) {
      if (data[at] !== 0xff) return null;
      const marker = data[at + 1];
      if (marker === 0xff) { at += 1; continue; }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { mime: "image/jpeg", ext: ".jpg", width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
      }
      at += 2 + data.readUInt16BE(at + 2);
    }
  }
  return null;
}

const bucket = () => supabaseAdmin.storage.from(env.storageBucket);

/** Checks and stores one picture. `ownerId` null = the platform's own (logos, occasions, the library). */
export async function saveImage(input: { actor: Actor; purpose: ImagePurpose; ownerId: string | null; buffer: Buffer }, context: AuditContext) {
  const { actor, purpose, ownerId, buffer } = input;
  if (buffer.length > MAX_IMAGE_BYTES) throw new ApiError(413, "FILE_TOO_LARGE", "الصورة أكبر من ٤ م.ب — اختاري صورة أصغر");
  const image = sniffImage(buffer);
  if (!image) throw new ApiError(422, "NOT_AN_IMAGE", "الملف ليس صورة — اختاري صورة PNG أو JPG أو WebP");
  if (!image.width || !image.height || image.width > MAX_IMAGE_SIDE || image.height > MAX_IMAGE_SIDE) throw new ApiError(422, "IMAGE_SIZE", "أبعاد الصورة غير مناسبة — اختاري صورة أصغر");
  if (ownerId) {
    const [{ count }] = await sql`select count(*)::int as count from images where owner_id = ${ownerId} and deleted_at is null`;
    if (count >= MAX_IMAGES_PER_USER) throw new ApiError(422, "TOO_MANY_IMAGES", "وصلتِ إلى الحد الأعلى من الصور — احذفي صورة لم تعودي تستخدمينها");
  }
  await ensureBucket();
  const id = randomUUID();
  const storagePath = `${actor.districtId}/images/${id}${image.ext}`;
  const upload = await bucket().upload(storagePath, buffer, { contentType: image.mime, upsert: false });
  if (upload.error) throw upload.error;
  try {
    await sql`insert into images ${sql({
      id, districtId: actor.districtId, ownerId, purpose, mimeType: image.mime, width: image.width, height: image.height,
      sizeBytes: buffer.length, storagePath, createdBy: actor.id,
    })}`;
    // Her own look is not work on her file, so it is not logged as activity; the platform's pictures are.
    if (!ownerId) await auditWith(sql, context, { action: "create", entity: "identity_image", entityId: id, after: { purpose } });
  } catch (failure) {
    await bucket().remove([storagePath]).catch(() => {});
    throw failure;
  }
  return { id, width: image.width, height: image.height };
}

/** A picture id she may put on something of hers: her own, live, and uploaded for one of these purposes. */
export async function ownImage(db: Sql, ownerId: string, id: string, purposes: readonly ImagePurpose[]) {
  const [row] = isUuid(id) ? await db`
    select id from images where id = ${id} and owner_id = ${ownerId} and deleted_at is null and purpose = any(${db.array([...purposes])}::text[])` : [];
  if (!row) throw notFound("الصورة غير موجودة");
  return id;
}

/** The same for the platform's own pictures (admin). */
export async function platformImage(db: Sql, districtId: string, id: string, purpose: ImagePurpose) {
  const [row] = isUuid(id) ? await db`
    select id from images where id = ${id} and district_id = ${districtId} and owner_id is null and deleted_at is null and purpose = ${purpose}` : [];
  if (!row) throw notFound("الصورة غير موجودة");
  return id;
}

/**
 * The picture if this user may see it: her own; the platform's in her district; and for the head, the photo and cover of a
 * member (or of the other head accounts) in her district. Backgrounds and school pictures stay private to their owner.
 */
export async function visibleImage(actor: Actor, id: string) {
  const [row] = isUuid(id) ? await sql`
    select i.*, p.deleted_at as owner_deleted_at from images i left join profiles p on p.id = i.owner_id
    where i.id = ${id} and i.district_id = ${actor.districtId} and i.deleted_at is null` : [];
  const allowed = row && (row.ownerId === null || row.ownerId === actor.id
    || (actor.role === "head" && !row.ownerDeletedAt && (row.purpose === "avatar" || row.purpose === "cover")));
  if (!allowed) throw notFound("الصورة غير موجودة");
  return { mimeType: String(row.mimeType), storagePath: String(row.storagePath) };
}

/** An image id never changes its bytes, so browsers may keep it; `public` only for the logos shown before sign-in. */
export async function serveImage(image: { mimeType: string; storagePath: string }, cache: "private" | "public") {
  const { data, error } = await bucket().download(image.storagePath);
  if (error || !data) throw notFound("الصورة غير موجودة");
  return new Response(new Uint8Array(await data.arrayBuffer()), {
    headers: {
      "content-type": image.mimeType, "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'",
      "cache-control": `${cache}, max-age=86400`, ...(cache === "private" ? { vary: "Authorization" } : {}),
    },
  });
}
