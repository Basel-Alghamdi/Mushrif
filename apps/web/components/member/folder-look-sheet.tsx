"use client";

import type { FolderScope } from "@rasd/schemas";
import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { errorText } from "../../lib/api";
import { FolderView } from "../identity/appearance-editor";
import { FolderArranger, type FolderParts } from "../identity/folder-arranger";
import { useIdentity } from "../identity/provider";
import { useMember } from "./context";
import { Sheet } from "./visits";

/** «تخصيص» above her folders: their colours, icons, order and pins, without leaving ملفاتي. */
export function FolderLookSheet({ scope, onClose }: { scope: FolderScope; onClose: () => void }) {
  const { ws, notify } = useMember();
  const { identity, appearance, saveAppearance } = useIdentity();
  const [draft, setDraft] = useState<FolderParts & Pick<typeof appearance, "folderView" | "cardSize">>(
    { folders: appearance.folders, order: appearance.order, pins: appearance.pins, folderView: appearance.folderView, cardSize: appearance.cardSize });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try { await saveAppearance(draft); notify("حُفظ شكل المجلدات"); onClose(); } catch (reason) { setError(errorText(reason)); setBusy(false); }
  };
  return (
    <Sheet title={scope === "school" ? "شكل مجلدات المدارس" : "شكل المجلدات"} onClose={onClose} footer={(
      <>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => void save()} disabled={busy}>{busy ? <LoaderCircle className="m-spin" aria-hidden /> : <Check aria-hidden />}حفظ</button>
      </>
    )}>
      <div className="m-form">
        <FolderView value={draft} onChange={parts => setDraft(now => ({ ...now, ...parts }))} />
        <p className="m-muted">لون كل مجلد وأيقونته ومكانه وتثبيته. الأسماء والملفات لا تتغيّر.</p>
        <FolderArranger layout={ws.folders} scope={scope} value={draft} library={identity.library} onChange={parts => setDraft(now => ({ ...now, ...parts }))} />
      </div>
    </Sheet>
  );
}
