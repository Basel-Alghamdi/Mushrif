"use client";

import type { DocumentInfo } from "@rasd/schemas";
import { Download, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadFile, errorText, fetchPreview } from "../../lib/api";

/**
 * Files the page can show in place: pictures everywhere, PDFs on a computer. Phones keep opening PDFs in their own viewer
 * (a PDF inside a page shows its first page only on iPhones).
 */
export const canViewHere = (document: Pick<DocumentInfo, "kind" | "name">) =>
  (document.kind === "image" && /\.(png|jpe?g|gif|webp)$/i.test(document.name))
  || (document.kind === "pdf" && window.matchMedia("(min-width: 900px) and (pointer: fine)").matches);

export function FileViewer({ document: file, onClose }: { document: Pick<DocumentInfo, "id" | "name" | "kind">; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    let current = true;
    let made = "";
    fetchPreview(`/attachments/${file.id}/preview`).then(value => { made = value; if (current) setUrl(value); else URL.revokeObjectURL(value); }, reason => { if (current) setError(errorText(reason)); });
    return () => { current = false; if (made) URL.revokeObjectURL(made); };
  }, [file.id]);

  return (
    <dialog ref={dialog} className="viewer" aria-label={file.name} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="viewer-in">
        <header>
          <b><bdi>{file.name}</bdi></b>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="تنزيل الملف" title="تنزيل"
            onClick={() => void downloadFile(`/attachments/${file.id}/download`, file.name).catch(reason => setError(errorText(reason)))}><Download aria-hidden /></button>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="إغلاق"><X aria-hidden /></button>
        </header>
        <div className="viewer-body">
          {error ? <p>{error}</p> : !url ? <LoaderCircle className="fb-spin" aria-label="جارٍ الفتح" /> : file.kind === "image" ? <img src={url} alt={file.name} /> : <iframe src={url} title={file.name} />}
        </div>
      </div>
    </dialog>
  );
}
