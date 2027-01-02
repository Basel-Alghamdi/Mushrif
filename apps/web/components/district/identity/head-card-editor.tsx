"use client";

import type { Statement } from "@rasd/schemas";
import { Check } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { api, errorText, getMe } from "../../../lib/api";
import { CardEditor } from "../../identity/card-editor";
import { useIdentity, useNotify } from "../../identity/provider";
import { useHead } from "../session";

const TITLES = ["رئيسة النطاق", "مساعدة رئيسة النطاق"];

/** The leadership card: her صفة, picture and cover, and the scope's vision, mission and values (one text for the whole scope). */
export function HeadCardEditor() {
  const head = useHead();
  const notify = useNotify();
  const { identity, ready, reload } = useIdentity();
  const [title, setTitle] = useState(head.title);
  const [statement, setStatement] = useState<Statement>(identity.statement);
  const [busy, setBusy] = useState(false);
  const touched = useRef(false);
  useEffect(() => { if (!touched.current) setStatement(identity.statement); }, [identity.statement]);
  const changed = (["vision", "mission", "values"] as const).filter(key => statement[key].trim() !== identity.statement[key]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (title.trim() !== head.title) { await api.patch("/district/me", { title: title.trim() }); await getMe(true); }
      if (changed.length) await api.patch("/district/statement", Object.fromEntries(changed.map(key => [key, statement[key].trim()])));
      touched.current = false;
      await reload();
      notify("حُفظت البطاقة");
    } catch (error) { notify(errorText(error), "error"); } finally { setBusy(false); }
  };

  return (
    <details className="card app-sec">
      <summary>البطاقة القيادية ورؤية النطاق</summary>
      <div className="app-sec-body">
        <CardEditor words={["quote", "signature"]} />
        <form className="card-ed-words" onSubmit={save}>
          <div className="field">
            <label className="field-label" htmlFor="head-title">الصفة</label>
            <input id="head-title" className="input" list="head-titles" value={title} maxLength={120} placeholder="رئيسة النطاق" onChange={event => setTitle(event.target.value)} />
            <datalist id="head-titles">{TITLES.map(item => <option key={item} value={item} />)}</datalist>
          </div>
          {([["vision", "رؤية النطاق"], ["mission", "رسالة النطاق"], ["values", "قيم النطاق"]] as const).map(([key, label]) => (
            <div key={key} className="field">
              <label className="field-label" htmlFor={`statement-${key}`}>{label} <span className="muted">(اختياري)</span></label>
              <textarea id={`statement-${key}`} className="input card-ed-box" rows={2} maxLength={1000} value={statement[key]} disabled={!ready}
                onChange={event => { touched.current = true; setStatement(now => ({ ...now, [key]: event.target.value })); }} />
            </div>
          ))}
          <button type="submit" className="btn btn-primary" disabled={busy || (!changed.length && title.trim() === head.title)}>{busy ? <span className="spinner spinner-light" /> : <Check aria-hidden />}حفظ</button>
        </form>
      </div>
    </details>
  );
}
