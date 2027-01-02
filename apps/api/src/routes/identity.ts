import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import {
  ANNOUNCEMENT_KINDS, AVATAR_ICONS, CALENDAR_EVENTS, CARD_LIMITS, DEFAULT_APPEARANCE, DEFAULT_LETTERHEAD, MEMBER_FOLDERS, OCCASION_CATEGORIES, ORNAMENTS,
  addDays, isDate, isHex, normalizeAppearance, normalizeLibrary, occasionOn, readSchedule, riyadhDate,
  type AcademicYear, type AdminAccount, type Appearance, type DateRange, type Identity, type OccasionSchedule, type Phrases, type TeamCard,
} from "@rasd/schemas";
import { audit, auditContext } from "../audit.js";
import { forgetActor, requireAdmin, requireHead, type AppEnv } from "../auth.js";
import { sql, type Row, type Sql } from "../db.js";
import { ApiError, fail, invalid, notFound, ok } from "../errors.js";
import {
  appearanceOf, academicYearOf, cardFrom, cardOf, districtIdentity, loadAnnouncements, loadOccasions, loadYears, occasionOf,
} from "../identity.js";
import {
  MAX_IMAGE_BYTES, OWN_PURPOSES, PLATFORM_PURPOSES, ownImage, platformImage, saveImage, serveImage, visibleImage, type ImagePurpose,
} from "../images.js";
import { assertFresh, cleanText, isUuid, p, parseFields, readBody, reject, type Parser } from "../parse.js";

const imageLimit = bodyLimit({ maxSize: MAX_IMAGE_BYTES + 64 * 1024, onError: c => c.json(fail("FILE_TOO_LARGE", "الصورة أكبر من ٤ م.ب — اختاري صورة أصغر"), 413) });

/** Text she typed: lines kept, edges trimmed. */
const prose = (max: number): Parser => value => String(p.text(max)(value)).replace(/\r\n/g, "\n").trim();
const date: Parser = value => (isDate(value) ? value : reject("التاريخ غير صحيح"));
const hex: Parser = value => (isHex(value) ? value.toLowerCase() : reject("اللون غير صحيح"));
const optionalId: Parser = value => (value === null || isUuid(value) ? value : reject("الصورة غير موجودة"));
const whole = (min: number, max: number, message: string): Parser => value => (Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? value : reject(message));
const nothing = () => invalid({ body: "لا توجد تغييرات للحفظ" });

/** A list of short lines (greetings, quotes): empty ones dropped. */
const lines = (limit: number, max: number): Parser => value => {
  if (!Array.isArray(value)) return reject("القائمة غير صحيحة");
  const clean = [...new Set(value.map(item => cleanText(item)).filter(Boolean))];
  if (clean.length > limit || clean.some(item => item.length > max)) return reject(`حتى ${limit} عبارة، كل عبارة حتى ${max} حرفاً`);
  return clean;
};

const ranges = (limit: number): Parser => value => {
  if (!Array.isArray(value) || value.length > limit) return reject("القائمة غير صحيحة");
  return value.map((item): DateRange => {
    const label = cleanText((item as DateRange | null)?.label).slice(0, 80);
    const { start, end } = (item ?? {}) as DateRange;
    if (!label) return reject("اكتبي اسماً لكل فترة") as never;
    if (!isDate(start) || !isDate(end) || end < start) return reject(`تاريخ «${label}» غير صحيح — تأكدي أن النهاية بعد البداية`) as never;
    return { label, start, end };
  }).sort((a, b) => a.start.localeCompare(b.start));
};
const calendarEvents: Parser = value => {
  if (!Array.isArray(value) || value.length > 30) return reject("القائمة غير صحيحة");
  return value.map(item => {
    const { kind, start, end } = (item ?? {}) as AcademicYear["events"][number];
    const known = CALENDAR_EVENTS.find(event => event.key === kind);
    if (!known) return reject("الموعد غير معروف");
    if (!isDate(start) || !isDate(end) || end < start) return reject(`تاريخ «${known.label}» غير صحيح — تأكدي أن النهاية بعد البداية`);
    return { kind, start, end };
  }).sort((a, b) => a.start.localeCompare(b.start));
};
const yearParsers: Record<string, Parser> = {
  hijri: value => cleanText(value).slice(0, 20) || reject("اكتبي العام الهجري، مثال: 1448-1449"),
  gregorian: value => cleanText(value).slice(0, 20) || reject("اكتبي العام الميلادي، مثال: 2026-2027"),
  terms: ranges(6), holidays: ranges(30), events: calendarEvents,
};

const occasionParsers: Record<string, Parser> = {
  name: value => { const name = cleanText(value).slice(0, 120); return name || reject("اكتبي اسم المناسبة"); },
  category: p.oneOf(OCCASION_CATEGORIES.map(item => item.key)),
  schedule: value => { const schedule = readSchedule(value); return typeof schedule === "string" ? reject(schedule) : schedule; },
  shiftDays: whole(-3, 3, "التقديم أو التأخير حتى ٣ أيام"),
  mode: p.oneOf(["auto", "on", "off"]),
  priority: whole(1, 100, "الأولوية من ١ إلى ١٠٠"),
  phrase: prose(240),
  primary: hex, secondary: hex,
  ornament: p.oneOf(ORNAMENTS),
  coverId: optionalId, logoId: optionalId,
};
/** The occasion's fields as columns. */
const occasionColumns = (db: Sql, { primary, secondary, schedule, ...values }: Record<string, unknown>): Row => ({
  ...values, ...(primary === undefined ? {} : { primaryColor: primary }), ...(secondary === undefined ? {} : { secondaryColor: secondary }),
  ...(schedule === undefined ? {} : { schedule: db.json(schedule as never) }),
});

const announcementParsers: Record<string, Parser> = {
  kind: p.oneOf(ANNOUNCEMENT_KINDS.map(item => item.key)),
  body: value => { const body = String(prose(1000)(value)); return body || reject("اكتبي نص الرسالة"); },
  startsOn: date, endsOn: date,
};

// The login page asks for the letterhead before anyone signed in; it changes rarely.
let publicIdentity: { value: unknown; expires: number } | null = null;

/** الهوية البصرية: what everyone sees, each user's own look and card, and the admin's registers. */
export function identityRoutes(app: Hono<AppEnv>) {
  // ───────── before sign-in: the letterhead and the two logos only ─────────
  app.get("/public/identity", async c => {
    if (!publicIdentity || publicIdentity.expires < Date.now()) {
      const [row] = await sql`select letterhead, ministry_logo_id, platform_logo_id from district_identity order by created_at limit 1`;
      publicIdentity = {
        value: { lines: row?.letterhead ?? DEFAULT_LETTERHEAD, ministryLogoId: row?.ministryLogoId ?? null, platformLogoId: row?.platformLogoId ?? null },
        expires: Date.now() + 60_000,
      };
    }
    return c.json(ok(publicIdentity.value));
  });
  app.get("/public/logos/:id", async c => {
    const id = c.req.param("id");
    const [row] = isUuid(id) ? await sql`
      select i.mime_type, i.storage_path from images i join district_identity d on i.id in (d.ministry_logo_id, d.platform_logo_id)
      where i.id = ${id} and i.deleted_at is null limit 1` : [];
    if (!row) throw notFound("الصورة غير موجودة");
    return serveImage({ mimeType: String(row.mimeType), storagePath: String(row.storagePath) }, "public");
  });

  // ───────── everyone signed in ─────────
  app.get("/identity", async c => {
    const actor = c.get("actor");
    const today = riyadhDate();
    const identity = await districtIdentity(sql, actor.districtId); // first: it fills the registers once
    const [years, occasions, announcements, appearance, card] = await Promise.all([
      loadYears(sql, actor.districtId), loadOccasions(sql, actor.districtId, true), loadAnnouncements(sql, actor.districtId, today),
      appearanceOf(sql, actor.id), cardOf(sql, actor.id),
    ]);
    const active = occasionOn(occasions, today, years);
    const answer: Identity = {
      today, ...identity, years, occasion: active && { ...active.occasion, label: active.label }, announcements, appearance, card,
      admin: actor.role === "head" && actor.platformAdmin,
    };
    return c.json(ok(answer));
  });

  app.get("/images/:id", async c => serveImage(await visibleImage(c.get("actor"), c.req.param("id")), "private"));

  // ───────── her own look ─────────
  // Each part sent replaces that part only, so changing a folder's colour on one device keeps the theme chosen on another.
  app.patch("/me/appearance", async c => {
    const actor = c.get("actor");
    const body = await readBody(c);
    const parts = Object.keys(DEFAULT_APPEARANCE).filter(key => key in body) as (keyof Appearance)[];
    if (!parts.length) throw nothing();
    const saved = await sql.begin(async tx => {
      await tx`insert into user_appearance (user_id) values (${actor.id}) on conflict (user_id) do nothing`;
      const [row] = await tx`select settings::text as settings from user_appearance where user_id = ${actor.id} for update`;
      const next = normalizeAppearance({ ...JSON.parse(String(row.settings)) as object, ...Object.fromEntries(parts.map(key => [key, body[key]])) });
      if (next.background.imageId && parts.includes("background")) {
        const [known] = await tx`
          select id from images where id = ${next.background.imageId} and deleted_at is null
            and ((owner_id = ${actor.id} and purpose = 'background') or (owner_id is null and district_id = ${actor.districtId} and purpose = 'library'))`;
        if (!known) throw notFound("الصورة غير موجودة");
      }
      await tx`update user_appearance set settings = ${JSON.stringify(next)}::text::jsonb where user_id = ${actor.id}`;
      return next;
    });
    return c.json(ok(saved));
  });
  // استعادة المظهر الافتراضي: the look only. Her card, files and folders stay as they are.
  app.delete("/me/appearance", async c => {
    await sql`delete from user_appearance where user_id = ${c.get("actor").id}`;
    return c.json(ok(DEFAULT_APPEARANCE));
  });

  app.patch("/me/card", async c => {
    const actor = c.get("actor");
    const values = parseFields(await readBody(c), {
      vision: prose(CARD_LIMITS.vision), mission: prose(CARD_LIMITS.mission), values: prose(CARD_LIMITS.values), quote: prose(CARD_LIMITS.quote),
      signature: prose(CARD_LIMITS.signature), avatarIcon: p.nullable(p.oneOf(AVATAR_ICONS)), photoId: optionalId, coverId: optionalId,
    });
    const keys = Object.keys(values);
    if (!keys.length) throw nothing();
    const { values: coreValues, ...rest } = values;
    const row: Row = { ...rest, ...(coreValues === undefined ? {} : { coreValues }) };
    const card = await sql.begin(async tx => {
      if (typeof values.photoId === "string") await ownImage(tx, actor.id, values.photoId, ["avatar"]);
      if (typeof values.coverId === "string") await ownImage(tx, actor.id, values.coverId, ["cover"]);
      const before = cardFrom((await tx`select * from professional_cards where user_id = ${actor.id} for update`)[0]);
      const [saved] = await tx`
        insert into professional_cards ${tx({ userId: actor.id, ...row })} on conflict (user_id) do update set ${tx(row)} returning *`;
      const after = cardFrom(saved);
      // رؤيتها ورسالتها وقيمها are part of her file; pictures and the line beside her name are only how it looks.
      const words = (["vision", "mission", "values"] as const).filter(key => keys.includes(key) && before[key] !== after[key]);
      for (const key of words) {
        const label = { vision: "الرؤية المهنية", mission: "الرسالة المهنية", values: "القيم المهنية" }[key];
        await audit(c, tx, { action: "update", entity: "professional_card", entityId: actor.id, field: key, before: before[key], after: { label, value: after[key] } });
      }
      return after;
    });
    return c.json(ok(card));
  });

  const readImage = async (c: Parameters<typeof audit>[0], purposes: readonly ImagePurpose[]) => {
    const purpose = c.req.query("purpose") as ImagePurpose;
    if (!purposes.includes(purpose)) throw invalid({ purpose: "نوع الصورة غير معروف" });
    const form = await c.req.parseBody().catch(() => ({}) as Record<string, unknown>);
    const file = [form.files, form.file].find((item): item is File => item instanceof File);
    if (!file) throw new ApiError(422, "NO_FILES", "اختاري صورة");
    return { purpose, buffer: Buffer.from(await file.arrayBuffer()) };
  };
  app.post("/me/images", imageLimit, async c => {
    const actor = c.get("actor");
    return c.json(ok(await saveImage({ actor, ownerId: actor.id, ...await readImage(c, OWN_PURPOSES) }, auditContext(c))), 201);
  });
  app.get("/me/images", async c => {
    const purpose = c.req.query("purpose") ?? "";
    return c.json(ok(await sql`
      select id, width, height, created_at from images where owner_id = ${c.get("actor").id} and purpose = ${purpose} and deleted_at is null
      order by created_at desc`));
  });
  app.delete("/me/images/:id", async c => {
    const actor = c.get("actor");
    const id = await ownImage(sql, actor.id, c.req.param("id"), OWN_PURPOSES);
    await sql.begin(async tx => {
      await tx`update images set deleted_at = now() where id = ${id}`;
      await tx`
        update professional_cards set photo_id = nullif(photo_id, ${id}::uuid), cover_id = nullif(cover_id, ${id}::uuid)
        where user_id = ${actor.id} and (photo_id = ${id} or cover_id = ${id})`;
    });
    return c.json(ok({ deleted: true }));
  });

  // ───────── رئيسة النطاق ومساعدتها ─────────
  // The team as equal cards: who each member is and facts about her file. No completion, no status, no order but the name.
  app.get("/district/leadership", async c => {
    const head = requireHead(c);
    const rows = await sql`
      select p.id, p.name, p.title, c.label as cluster_label, k.avatar_icon, k.photo_id, k.vision, k.mission, k.core_values, k.quote,
        (select a.at from audit_log a where a.cluster_id = c.id and a.actor_id = p.id and a.action not in ('read_pii', 'activate', 'accept', 'reset_password')
          order by a.at desc limit 1) as last_activity_at,
        (select count(*)::int from folders f where f.cluster_id = c.id and f.scope = 'member' and f.deleted_at is null) as folder_count,
        (select count(*) > 0 from folders f where f.cluster_id = c.id) as has_folders,
        (select count(*)::int from attachments a where a.cluster_id = c.id and a.deleted_at is null) as document_count,
        (select count(*)::int from schools s where s.cluster_id = c.id and s.deleted_at is null) as school_count
      from profiles p
        join clusters c on c.member_id = p.id left join professional_cards k on k.user_id = p.id
      where c.district_id = ${head.districtId} and p.deleted_at is null`;
    const team = rows.map((row): TeamCard => ({
      id: String(row.id), name: String(row.name), title: String(row.title ?? ""), clusterLabel: String(row.clusterLabel ?? ""),
      avatarIcon: row.avatarIcon ?? null, photoId: row.photoId ?? null, vision: row.vision ?? "", mission: row.mission ?? "", values: row.coreValues ?? "", quote: row.quote ?? "",
      lastActivityAt: row.lastActivityAt ? (row.lastActivityAt as Date).toISOString() : null,
      folderCount: row.hasFolders ? Number(row.folderCount) : MEMBER_FOLDERS.length, documentCount: Number(row.documentCount), schoolCount: Number(row.schoolCount),
    })).sort((a, b) => a.name.localeCompare(b.name, "ar"));
    return c.json(ok(team));
  });

  app.patch("/district/statement", async c => {
    const head = requireHead(c);
    const values = parseFields(await readBody(c), { vision: prose(1000), mission: prose(1000), values: prose(1000) });
    if (!Object.keys(values).length) throw nothing();
    await districtIdentity(sql, head.districtId);
    const { values: coreValues, ...rest } = values;
    const row: Row = { ...rest, ...(coreValues === undefined ? {} : { coreValues }) };
    await sql.begin(async tx => {
      await tx`update district_identity set ${tx(row)} where district_id = ${head.districtId}`;
      await audit(c, tx, { action: "update", entity: "district_statement", entityId: head.districtId, clusterId: null, after: values });
    });
    return c.json(ok((await districtIdentity(sql, head.districtId)).statement));
  });

  /** صفتها as it shows under her name («رئيسة النطاق», «مساعدة رئيسة النطاق»). Her permissions do not depend on it. */
  app.patch("/district/me", async c => {
    const head = requireHead(c);
    const { title } = parseFields(await readBody(c), { title: value => cleanText(value).slice(0, 120) }) as { title?: string };
    if (title === undefined) throw nothing();
    await sql.begin(async tx => {
      await tx`update profiles set title = ${title} where id = ${head.id}`;
      await audit(c, tx, { action: "update", entity: "account", entityId: head.id, clusterId: null, field: "title", before: head.title, after: title });
    });
    forgetActor(head.id);
    return c.json(ok({ title }));
  });

  // ───────── الرسائل العامة ─────────
  app.get("/district/announcements", async c => c.json(ok(await loadAnnouncements(sql, requireHead(c).districtId, null))));
  app.post("/district/announcements", async c => {
    const head = requireHead(c);
    const body = await readBody(c);
    const values = parseFields({ kind: body.kind ?? "", body: body.body ?? "", startsOn: body.startsOn ?? riyadhDate(), endsOn: body.endsOn ?? "" }, announcementParsers);
    checkPeriod(values.startsOn as string, values.endsOn as string);
    const id = await sql.begin(async tx => {
      const [row] = await tx`insert into announcements ${tx({ ...values, districtId: head.districtId, authorId: head.id })} returning id`;
      await audit(c, tx, { action: "create", entity: "announcement", entityId: String(row.id), clusterId: null, after: values });
      return String(row.id);
    });
    return c.json(ok((await loadAnnouncements(sql, head.districtId, null)).find(item => item.id === id)), 201);
  });
  app.patch("/district/announcements/:id", async c => {
    const head = requireHead(c);
    const values = parseFields(await readBody(c), announcementParsers);
    if (!Object.keys(values).length) throw nothing();
    const id = c.req.param("id");
    await sql.begin(async tx => {
      const [row] = isUuid(id) ? await tx`
        select *, starts_on::text as starts, ends_on::text as ends from announcements where id = ${id} and district_id = ${head.districtId} and deleted_at is null for update` : [];
      if (!row) throw notFound("الرسالة غير موجودة");
      checkPeriod(String(values.startsOn ?? row.starts), String(values.endsOn ?? row.ends));
      await tx`update announcements set ${tx(values)} where id = ${id}`;
      await audit(c, tx, { action: "update", entity: "announcement", entityId: id, clusterId: null, before: { body: row.body, startsOn: row.starts, endsOn: row.ends }, after: values });
    });
    return c.json(ok((await loadAnnouncements(sql, head.districtId, null)).find(item => item.id === id)));
  });
  app.delete("/district/announcements/:id", async c => {
    const head = requireHead(c);
    const id = c.req.param("id");
    await sql.begin(async tx => {
      const [row] = isUuid(id) ? await tx`update announcements set deleted_at = now() where id = ${id} and district_id = ${head.districtId} and deleted_at is null returning id, body` : [];
      if (!row) throw notFound("الرسالة غير موجودة");
      await audit(c, tx, { action: "delete", entity: "announcement", entityId: id, clusterId: null, before: { body: row.body } });
    });
    return c.json(ok({ deleted: true }));
  });

  // ───────── مسؤول النظام ─────────
  app.get("/district/identity", async c => {
    const admin = requireAdmin(c);
    const identity = await districtIdentity(sql, admin.districtId);
    const [years, occasions, accounts] = await Promise.all([
      loadYears(sql, admin.districtId), loadOccasions(sql, admin.districtId),
      sql`select id, name, email, title, platform_admin as admin from profiles where district_id = ${admin.districtId} and role = 'head' and deleted_at is null order by created_at`,
    ]);
    return c.json(ok({ today: riyadhDate(), ...identity, years, occasions, accounts: accounts as unknown as AdminAccount[] }));
  });

  app.patch("/district/identity", async c => {
    const admin = requireAdmin(c);
    const body = await readBody(c);
    const values = parseFields(body, {
      lines: value => { const clean = lines(7, 90)(value) as string[]; return clean.length ? clean : reject("اكتبي سطراً واحداً على الأقل في الكليشة"); },
      ministryLogoId: optionalId, platformLogoId: optionalId,
      phrases: value => {
        const input = (value ?? {}) as Partial<Phrases>;
        return { morning: lines(20, 60)(input.morning ?? []), evening: lines(20, 60)(input.evening ?? []), quotes: lines(100, 160)(input.quotes ?? []) };
      },
      library: value => normalizeLibrary(value),
    });
    if (!Object.keys(values).length) throw nothing();
    const before = await districtIdentity(sql, admin.districtId);
    await sql.begin(async tx => {
      for (const key of ["ministryLogoId", "platformLogoId"] as const) if (typeof values[key] === "string") await platformImage(tx, admin.districtId, values[key] as string, "logo");
      const library = values.library as ReturnType<typeof normalizeLibrary> | undefined;
      if (library) for (const image of library.images) await platformImage(tx, admin.districtId, image.id, "library");
      await tx`update district_identity set ${tx({
        ...("lines" in values ? { letterhead: values.lines as string[] } : {}),
        ...("ministryLogoId" in values ? { ministryLogoId: values.ministryLogoId as string | null } : {}),
        ...("platformLogoId" in values ? { platformLogoId: values.platformLogoId as string | null } : {}),
        ...("phrases" in values ? { phrases: tx.json(values.phrases as never) } : {}),
        ...(library ? { library: tx.json(library as never) } : {}),
      })} where district_id = ${admin.districtId}`;
      await audit(c, tx, { action: "update", entity: "district_identity", entityId: admin.districtId, clusterId: null, before: before.institution, after: values });
    });
    publicIdentity = null;
    return c.json(ok(await districtIdentity(sql, admin.districtId)));
  });

  app.post("/district/images", imageLimit, async c => {
    const admin = requireAdmin(c);
    return c.json(ok(await saveImage({ actor: admin, ownerId: null, ...await readImage(c, PLATFORM_PURPOSES) }, auditContext(c))), 201);
  });

  // إدارة الصلاحيات المعتمدة: which of the head accounts manage the identity. Nothing else about an account changes here.
  app.patch("/district/admins/:id", async c => {
    const admin = requireAdmin(c);
    const body = await readBody(c);
    const id = c.req.param("id");
    if (typeof body.admin !== "boolean") throw invalid({ admin: "الحالة مطلوبة" });
    await sql.begin(async tx => {
      const heads = await tx`select id, platform_admin from profiles where district_id = ${admin.districtId} and role = 'head' and deleted_at is null for update`;
      if (!heads.some(row => row.id === id)) throw notFound("الحساب غير موجود");
      if (!body.admin && !heads.some(row => row.id !== id && row.platformAdmin)) throw new ApiError(422, "LAST_ADMIN", "لا بد من مسؤول نظام واحد على الأقل");
      await tx`update profiles set platform_admin = ${body.admin as boolean} where id = ${id}`;
      await audit(c, tx, { action: "update", entity: "account", entityId: id, clusterId: null, field: "platformAdmin", after: body.admin });
    });
    forgetActor(id);
    return c.json(ok({ id, admin: body.admin }));
  });

  // ───────── المناسبات ─────────
  const readOccasion = async (db: Sql, districtId: string, id: string) => {
    const [row] = isUuid(id) ? await db`select *, schedule::text as schedule_json from occasions where id = ${id} and district_id = ${districtId} and deleted_at is null` : [];
    if (!row) throw notFound("المناسبة غير موجودة");
    return row;
  };
  const checkOccasionImages = async (db: Sql, districtId: string, values: Record<string, unknown>) => {
    for (const key of ["coverId", "logoId"]) if (typeof values[key] === "string") await platformImage(db, districtId, values[key] as string, "occasion");
  };
  app.post("/district/occasions", async c => {
    const admin = requireAdmin(c);
    const body = await readBody(c);
    const values = parseFields({ name: "", schedule: null, ...body }, occasionParsers);
    await districtIdentity(sql, admin.districtId);
    const row = await sql.begin(async tx => {
      await checkOccasionImages(tx, admin.districtId, values);
      const [{ next }] = await tx`select coalesce(max(sort_order) + 1, 0)::int as next from occasions where district_id = ${admin.districtId}`;
      const [created] = await tx`insert into occasions ${tx(occasionColumns(tx, {
        category: "professional", primary: "#0f6068", secondary: "#8fd0c8", ...values, districtId: admin.districtId, sortOrder: next,
      }))} returning id`;
      await audit(c, tx, { action: "create", entity: "occasion", entityId: String(created.id), clusterId: null, after: values });
      return readOccasion(tx, admin.districtId, String(created.id));
    });
    return c.json(ok(occasionOf(row)), 201);
  });
  app.patch("/district/occasions/:id", async c => {
    const admin = requireAdmin(c);
    const body = await readBody(c);
    const values = parseFields(body, occasionParsers) as Record<string, unknown> & { schedule?: OccasionSchedule };
    if (!Object.keys(values).length) throw nothing();
    const row = await sql.begin(async tx => {
      const before = await readOccasion(tx, admin.districtId, c.req.param("id"));
      assertFresh(body, before);
      await checkOccasionImages(tx, admin.districtId, values);
      await tx`update occasions set ${tx(occasionColumns(tx, values))} where id = ${before.id}`;
      await audit(c, tx, { action: "update", entity: "occasion", entityId: String(before.id), clusterId: null, before: occasionOf(before), after: values });
      return readOccasion(tx, admin.districtId, String(before.id));
    });
    return c.json(ok(occasionOf(row)));
  });
  app.delete("/district/occasions/:id", async c => {
    const admin = requireAdmin(c);
    await sql.begin(async tx => {
      const row = await readOccasion(tx, admin.districtId, c.req.param("id"));
      await tx`update occasions set deleted_at = now() where id = ${row.id}`;
      await audit(c, tx, { action: "delete", entity: "occasion", entityId: String(row.id), clusterId: null, before: occasionOf(row) });
    });
    return c.json(ok({ deleted: true }));
  });
  app.post("/district/occasions/:id/restore", async c => {
    const admin = requireAdmin(c);
    const id = c.req.param("id");
    const row = await sql.begin(async tx => {
      const [restored] = isUuid(id) ? await tx`update occasions set deleted_at = null where id = ${id} and district_id = ${admin.districtId} and deleted_at is not null returning id` : [];
      if (!restored) throw notFound("المناسبة غير موجودة");
      await audit(c, tx, { action: "restore", entity: "occasion", entityId: id, clusterId: null });
      return readOccasion(tx, admin.districtId, id);
    });
    return c.json(ok(occasionOf(row)));
  });

  // ───────── التقويم الدراسي ─────────
  const yearColumns = (db: Sql, { terms, holidays, events, ...values }: Record<string, unknown>): Row => ({
    ...values, ...Object.fromEntries(Object.entries({ terms, holidays, events }).filter(([, value]) => value !== undefined).map(([key, value]) => [key, db.json(value as never)])),
  });
  const readYear = async (db: Sql, districtId: string, id: string) => {
    const [row] = isUuid(id) ? await db`
      select id, hijri, gregorian, terms::text as terms_json, holidays::text as holidays_json, events::text as events_json from academic_years
      where id = ${id} and district_id = ${districtId} and deleted_at is null` : [];
    if (!row) throw notFound("العام الدراسي غير موجود");
    return academicYearOf(row);
  };
  app.post("/district/years", async c => {
    const admin = requireAdmin(c);
    const values = parseFields({ hijri: "", gregorian: "", terms: [], holidays: [], events: [], ...await readBody(c) }, yearParsers);
    await districtIdentity(sql, admin.districtId);
    const year = await sql.begin(async tx => {
      const [row] = await tx`insert into academic_years ${tx(yearColumns(tx, { ...values, districtId: admin.districtId }))} returning id`;
      await audit(c, tx, { action: "create", entity: "academic_year", entityId: String(row.id), clusterId: null, after: values });
      return readYear(tx, admin.districtId, String(row.id));
    });
    return c.json(ok(year), 201);
  });
  app.patch("/district/years/:id", async c => {
    const admin = requireAdmin(c);
    const values = parseFields(await readBody(c), yearParsers);
    if (!Object.keys(values).length) throw nothing();
    const year = await sql.begin(async tx => {
      const before = await readYear(tx, admin.districtId, c.req.param("id"));
      await tx`update academic_years set ${tx(yearColumns(tx, values))} where id = ${before.id}`;
      await audit(c, tx, { action: "update", entity: "academic_year", entityId: before.id, clusterId: null, before, after: values });
      return readYear(tx, admin.districtId, before.id);
    });
    return c.json(ok(year));
  });
  app.delete("/district/years/:id", async c => {
    const admin = requireAdmin(c);
    await sql.begin(async tx => {
      const before = await readYear(tx, admin.districtId, c.req.param("id"));
      await tx`update academic_years set deleted_at = now() where id = ${before.id}`;
      await audit(c, tx, { action: "delete", entity: "academic_year", entityId: before.id, clusterId: null, before });
    });
    return c.json(ok({ deleted: true }));
  });
}

/** A message shows for at most a year, and never ends before it starts. */
function checkPeriod(startsOn: string, endsOn: string) {
  if (endsOn < startsOn) throw invalid({ endsOn: "تاريخ الانتهاء قبل تاريخ النشر" });
  if (endsOn > addDays(startsOn, 366)) throw invalid({ endsOn: "مدة الظهور حتى سنة واحدة" });
}
