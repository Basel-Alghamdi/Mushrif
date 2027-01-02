"use client";

import type { DocumentInfo, DocumentPlacement } from "@rasd/schemas";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, Palette } from "lucide-react";
import { Suspense, useState } from "react";
import { FolderBrowser, type FolderLocation } from "../../../components/files/folder-browser";
import { canViewHere, FileViewer } from "../../../components/identity/file-viewer";
import { FolderLookSheet } from "../../../components/member/folder-look-sheet";
import { useIdentity, useNotify } from "../../../components/identity/provider";
import { useActions } from "../../../components/member/actions";
import { useMember } from "../../../components/member/context";
import { ApiError, downloadFile, errorText } from "../../../lib/api";

/** ملفاتي: her ملف الإنجاز. The open folder lives in the address (?f=folder&s=school) so back and links work. */
export default function FilesPage() {
  return (
    <div className="m-page">
      <h1>ملفاتي</h1>
      <Suspense fallback={null}><Files /></Suspense>
    </div>
  );
}

function Files() {
  const { ws, documents, notify, reload } = useMember();
  const { uploadDocument, moveDocument, removeDocument, editFolder } = useActions();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() ?? "/cluster/files";
  const { appearance, saveAppearance } = useIdentity();
  const say = useNotify();
  const [viewing, setViewing] = useState<DocumentInfo | null>(null);
  const [styling, setStyling] = useState(false);
  const location: FolderLocation = { folder: params.get("f") || undefined, schoolId: params.get("s") || undefined };

  const navigate = (to: FolderLocation) => {
    const query = new URLSearchParams();
    if (to.schoolId) query.set("s", to.schoolId);
    if (to.folder) query.set("f", to.folder);
    const search = query.toString();
    router.push(search ? `${pathname}?${search}` : pathname);
    window.scrollTo({ top: 0 });
  };

  // رئيسة النطاق changed her folders since they loaded (the folder is gone): show the current ones and let her choose again.
  const refolder = async (error: unknown) => {
    if (!(error instanceof ApiError && error.code === "INVALID_FOLDER")) throw error;
    await reload();
    notify("غيّرت رئيسة النطاق المجلدات — اختاري مجلداً", { tone: "info" });
  };

  const upload = async (files: File[], placement: DocumentPlacement) => {
    let done = 0;
    try {
      for (const file of files) {
        await uploadDocument(file, placement);
        done += 1;
      }
    } catch (error) {
      await refolder(error);
      return;
    }
    if (done) notify(done === 1 ? "رُفع الملف" : "رُفعت الملفات");
  };

  const move = (document: DocumentInfo, placement: DocumentPlacement) => moveDocument(document, placement).catch(refolder);

  // Pictures (and PDFs on a computer) open in place; everything else as before.
  const open = (document: DocumentInfo) => canViewHere(document) ? setViewing(document) : void
    downloadFile(`/attachments/${document.id}/download`, document.name, true).catch(error => notify(errorText(error), { tone: "error" }));

  const view = appearance.folderView === "grid" ? "list" : "grid";

  return (
    <>
    <FolderBrowser
      documents={documents}
      schools={ws.schools}
      folders={ws.folders}
      location={location}
      onNavigate={navigate}
      onUpload={upload}
      onMove={move}
      onRemove={removeDocument}
      onOpen={open}
      onFolder={editFolder}
      look={appearance}
      actions={(
        <span className="fb-view">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void saveAppearance({ folderView: view }).catch(error => say(errorText(error), "error"))}>
            {view === "list" ? <List aria-hidden /> : <LayoutGrid aria-hidden />}{view === "list" ? "عرض قائمة" : "عرض مربعات"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStyling(true)}><Palette aria-hidden />تخصيص</button>
        </span>
      )}
      noSchools={<p className="m-lead">أضيفي مدارسك من <Link href="/cluster/schools" className="m-link">مدارسي</Link> لتظهر مجلداتها هنا.</p>}
    />
    {viewing && <FileViewer document={viewing} onClose={() => setViewing(null)} />}
    {styling && <FolderLookSheet scope={location.schoolId ? "school" : "member"} onClose={() => setStyling(false)} />}
    </>
  );
}
