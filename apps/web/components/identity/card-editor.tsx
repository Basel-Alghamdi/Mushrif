"use client";

import { AVATAR_ICONS, CARD_LIMITS, type ProfessionalCard } from "@rasd/schemas";
import { Check, LoaderCircle } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { errorText } from "../../lib/api";
import { PictureField } from "./controls";
import { ICONS } from "./icons";
import { useIdentity, useNotify } from "./provider";

type Words = Pick<ProfessionalCard, "vision" | "mission" | "values" | "quote" | "signature">;
const wordsOf = ({ vision, mission, values, quote, signature }: ProfessionalCard): Words => ({ vision, mission, values, quote, signature });

const FIELDS: { key: keyof Words; label: string; rows: number; placeholder: string; hint?: string }[] = [
  { key: "vision", label: "الرؤية المهنية", rows: 2, placeholder: "مثال: إشراف يصنع أثراً مستداماً في مدارسنا" },
  { key: "mission", label: "الرسالة المهنية", rows: 2, placeholder: "مثال: تمكين القيادات المدرسية ودعم التعليم" },
  { key: "values", label: "القيم المهنية", rows: 2, placeholder: "مثال: الأمانة، الإتقان، التعاون" },
  { key: "quote", label: "عبارة أو اقتباس مهني", rows: 1, placeholder: "تظهر تحت اسمك" },
  { key: "signature", label: "توقيع مهني", rows: 1, placeholder: "مثال: أ. نورة", hint: "للعرض في البطاقة فقط، وليس توقيعاً رقمياً معتمداً." },
];

/** The professional card's own fields, all optional. `words`: which of them this page shows (the head's vision is the scope's). */
export function CardEditor({ words = ["vision", "mission", "values", "quote", "signature"] }: { words?: (keyof Words)[] }) {
  const { identity, ready, saveCard } = useIdentity();
  const notify = useNotify();
  const { card } = identity;
  const [draft, setDraft] = useState<Words>(wordsOf(card));
  const [busy, setBusy] = useState(false);
  const touched = useRef(false);
  useEffect(() => { if (!touched.current) setDraft(wordsOf(card)); }, [card]);
  const changed = words.filter(key => draft[key].trim() !== card[key]);

  const keep = async (parts: Partial<ProfessionalCard>, text: string) => { await saveCard(parts); notify(text); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!changed.length) return;
    setBusy(true);
    try {
      await keep(Object.fromEntries(changed.map(key => [key, draft[key].trim()])), "حُفظت البطاقة");
      touched.current = false;
    } catch (error) { notify(errorText(error), "error"); } finally { setBusy(false); }
  };

  if (!ready) return <i className="skeleton fb-skeleton" aria-label="جارٍ التحميل" />;
  return (
    <div className="card-ed">
      <div className="app-two">
        <PictureField label="الصورة الشخصية" hint="اختيارية، وتراها رئيسة النطاق ومساعدتها." purpose="avatar" imageId={card.photoId} onChange={photoId => keep({ photoId }, photoId ? "حُفظت الصورة" : "أُزيلت الصورة")} />
        <PictureField label="صورة الغلاف" hint="اختيارية." purpose="cover" wide imageId={card.coverId} onChange={coverId => keep({ coverId }, coverId ? "حُفظ الغلاف" : "أُزيل الغلاف")} />
      </div>
      <div className="ctl" role="group" aria-label="رمز مهني بدل الصورة">
        <span className="field-label">أو رمز مهني بدل الصورة</span>
        <div className="ctl-icons">
          <button type="button" className={card.avatarIcon ? "" : "is-on"} aria-pressed={!card.avatarIcon} onClick={() => void keep({ avatarIcon: null }, "حُفظ الرمز").catch(error => notify(errorText(error), "error"))}>أحرف</button>
          {AVATAR_ICONS.map(key => {
            const Icon = ICONS[key];
            return (
              <button key={key} type="button" className={card.avatarIcon === key ? "is-on" : ""} aria-pressed={card.avatarIcon === key} aria-label={`رمز ${key}`}
                onClick={() => void keep({ avatarIcon: key }, "حُفظ الرمز").catch(error => notify(errorText(error), "error"))}><Icon aria-hidden /></button>
            );
          })}
        </div>
      </div>
      <form className="card-ed-words" onSubmit={save}>
        {FIELDS.filter(field => words.includes(field.key)).map(field => (
          <div key={field.key} className="field">
            <label className="field-label" htmlFor={`card-${field.key}`}>{field.label} <span className="muted">(اختياري)</span></label>
            <textarea id={`card-${field.key}`} className="input card-ed-box" rows={field.rows} maxLength={CARD_LIMITS[field.key]} value={draft[field.key]} placeholder={field.placeholder}
              onChange={event => { touched.current = true; setDraft(now => ({ ...now, [field.key]: event.target.value })); }} />
            {field.hint && <small className="field-hint">{field.hint}</small>}
          </div>
        ))}
        <button type="submit" className="btn btn-primary" disabled={busy || !changed.length}>{busy ? <LoaderCircle className="fb-spin" aria-hidden /> : <Check aria-hidden />}حفظ البطاقة</button>
      </form>
    </div>
  );
}
