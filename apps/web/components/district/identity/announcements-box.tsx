"use client";

import { ANNOUNCEMENT_KINDS, addDays, type Announcement } from "@rasd/schemas";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, errorText, redirectIfSignedOut } from "../../../lib/api";
import { gregorianText, hijriText } from "../../../lib/identity/dates";
import { kindLabel } from "../../identity/announcements";
import { useIdentity } from "../../identity/provider";
import { ConfirmDialog, Dialog } from "../dialog";
import { useToast } from "../toast";

/** الرسائل العامة: what the team reads now or will read, and a new one. */
export function AnnouncementsBox() {
  const toast = useToast();
  const { identity, reload } = useIdentity();
  const { today } = identity;
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [editing, setEditing] = useState<Announcement | "new" | null>(null);
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const [past, setPast] = useState(false);

  const load = useCallback(async () => {
    try { setItems(await api.get<Announcement[]>("/district/announcements")); } catch (reason) { if (!redirectIfSignedOut(reason)) setItems([]); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const refresh = async () => { await Promise.all([load(), reload().catch(() => {})]); };

  const status = (item: Announcement) => (item.endsOn < today ? "انتهت" : item.startsOn > today ? `تظهر من ${hijriText(item.startsOn)}` : `ظاهرة حتى ${hijriText(item.endsOn)}`);
  const current = (items ?? []).filter(item => item.endsOn >= today);
  const shown = past ? items ?? [] : current;

  return (
    <section className="card lead-box" aria-labelledby="lead-messages">
      <div className="lead-head">
        <h2 id="lead-messages">الرسائل العامة للفريق</h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing("new")}><Plus aria-hidden />رسالة جديدة</button>
      </div>
      {!items ? <i className="skeleton" style={{ height: 64 }} /> : shown.length ? (
        <ul className="lead-msgs">
          {shown.map(item => (
            <li key={item.id}>
              <div><p>{item.body}</p><small>{kindLabel(item.kind)} · {status(item)}</small></div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setEditing(item)} aria-label="تعديل الرسالة"><Pencil aria-hidden /></button>
              <button type="button" className="btn btn-ghost btn-icon fb-danger" onClick={() => setRemoving(item)} aria-label="حذف الرسالة"><Trash2 aria-hidden /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">لا توجد رسالة ظاهرة الآن. تظهر رسالتك في الواجهة الرئيسية لكل العضوات.</p>}
      {(items ?? []).length > current.length && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPast(value => !value)}>{past ? "إخفاء الرسائل السابقة" : "الرسائل السابقة"}</button>}

      {editing && <MessageDialog item={editing === "new" ? null : editing} today={today} onClose={() => setEditing(null)} onSaved={async () => { await refresh(); toast(editing === "new" ? "نُشرت الرسالة" : "حُفظت الرسالة"); }} />}
      {removing && (
        <ConfirmDialog title="حذف الرسالة؟" description="تختفي من واجهات العضوات مباشرة." confirmLabel="حذف" danger onClose={() => setRemoving(null)}
          onConfirm={async () => { await api.del(`/district/announcements/${removing.id}`); await refresh(); toast("حُذفت الرسالة"); }} />
      )}
    </section>
  );
}

function MessageDialog({ item, today, onClose, onSaved }: { item: Announcement | null; today: string; onClose: () => void; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState({ kind: item?.kind ?? "welcome" as Announcement["kind"], body: item?.body ?? "", startsOn: item?.startsOn ?? today, endsOn: item?.endsOn ?? addDays(today, 6) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      if (item) await api.patch(`/district/announcements/${item.id}`, draft); else await api.post("/district/announcements", draft);
      await onSaved();
      onClose();
    } catch (reason) { setError(errorText(reason)); setBusy(false); }
  };
  const date = (key: "startsOn" | "endsOn", label: string) => (
    <div className="field">
      <label className="field-label" htmlFor={`msg-${key}`}>{label}</label>
      <input id={`msg-${key}`} type="date" className="input" value={draft[key]} min={key === "endsOn" ? draft.startsOn : undefined} onChange={event => { const value = event.target.value; if (value) setDraft(now => ({ ...now, [key]: value })); }} />
      <small className="field-hint">{hijriText(draft[key])} · <bdi dir="ltr">{gregorianText(draft[key])}</bdi></small>
    </div>
  );
  return (
    <Dialog title={item ? "تعديل الرسالة" : "رسالة عامة للفريق"} onClose={onClose} footer={<>
      <button className="btn btn-secondary" onClick={onClose} disabled={busy}>رجوع</button>
      <button className="btn btn-primary" onClick={() => void save()} disabled={busy || !draft.body.trim()}>{busy ? <span className="spinner spinner-light" /> : <Megaphone aria-hidden />}{item ? "حفظ" : "نشر"}</button>
    </>}>
      <div className="field">
        <label className="field-label" htmlFor="msg-body">نص الرسالة</label>
        <textarea id="msg-body" className="input" rows={4} maxLength={1000} value={draft.body} onChange={event => setDraft(now => ({ ...now, body: event.target.value }))} placeholder="مثال: شكراً لكل عضوة على جهدها هذا الأسبوع." />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="msg-kind">النوع</label>
        <select id="msg-kind" className="input" value={draft.kind} onChange={event => setDraft(now => ({ ...now, kind: event.target.value as Announcement["kind"] }))}>
          {ANNOUNCEMENT_KINDS.map(kind => <option key={kind.key} value={kind.key}>{kind.label}</option>)}
        </select>
      </div>
      <div className="app-two">{date("startsOn", "تظهر من")}{date("endsOn", "حتى نهاية يوم")}</div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </Dialog>
  );
}
