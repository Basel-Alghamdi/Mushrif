"use client";

import { useEffect, useState } from "react";
import { api, API_URL, fetchImage } from "../api";

/** Pictures already fetched in this tab, by id (an id never changes its picture). */
const pictures = new Map<string, Promise<string>>();

/** An object URL for a private picture, or null while it loads or when it cannot be read. */
export function usePicture(id: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    setUrl(null);
    if (!id) return;
    let request = pictures.get(id);
    if (!request) {
      request = fetchImage(id);
      pictures.set(id, request);
      request.catch(() => pictures.delete(id)); // tried again next time
    }
    request.then(value => { if (current) setUrl(value); }, () => {});
    return () => { current = false; };
  }, [id]);
  return url;
}

/** The two official logos are public (the sign-in page shows them). */
export const logoUrl = (id: string) => `${API_URL}/api/v1/public/logos/${id}`;

export type PicturePurpose = "avatar" | "cover" | "background" | "school" | "logo" | "occasion" | "library";
const MAX_SIDE: Record<PicturePurpose, number> = { avatar: 480, cover: 1600, background: 1920, school: 900, logo: 640, occasion: 1600, library: 1920 };
const MAX_SOURCE = 30 * 1024 * 1024;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>(done => canvas.toBlob(done, type, quality));

/**
 * The picture made light before it is sent: scaled to what the page needs and re-encoded, which also drops what the phone
 * wrote into it (place, time, device). A photo for the card is cut square; logos keep their transparency.
 */
export async function preparePicture(file: File, purpose: PicturePurpose, { transparent = false } = {}): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") throw new Error("اختاري صورة بصيغة PNG أو JPG أو WebP");
  if (file.size > MAX_SOURCE) throw new Error("الصورة أكبر من ٣٠ م.ب — اختاري صورة أصغر");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) throw new Error("تعذّر قراءة الصورة — جرّبي صورة JPG أو PNG");
  const square = purpose === "avatar" ? Math.min(bitmap.width, bitmap.height) : 0;
  const [sourceWidth, sourceHeight] = square ? [square, square] : [bitmap.width, bitmap.height];
  const scale = Math.min(1, MAX_SIDE[purpose] / Math.max(sourceWidth, sourceHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - sourceWidth) / 2, (bitmap.height - sourceHeight) / 2, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob = await toBlob(canvas, "image/webp", 0.84);
  // Safari does not write WebP: it answers with PNG, which is heavy for photos.
  if (blob?.type !== "image/webp") blob = await toBlob(canvas, transparent ? "image/png" : "image/jpeg", 0.84);
  if (!blob) throw new Error("تعذّر تجهيز الصورة — جرّبي صورة أخرى");
  return new File([blob], `picture.${blob.type.split("/")[1]}`, { type: blob.type });
}

/** Uploads a picture and returns its id. `platform`: the admin's (logos, occasions, the library). */
export async function uploadPicture(file: File, purpose: PicturePurpose, options: { platform?: boolean; transparent?: boolean } = {}) {
  const ready = await preparePicture(file, purpose, options);
  const { id } = await api.upload<{ id: string }>(`${options.platform ? "/district" : "/me"}/images?purpose=${purpose}`, [ready]);
  return id;
}
