"use client";

import {
  ACADEMIC_MOMENTS, GREGORIAN_MONTHS, HIJRI_MONTHS, OCCASION_CATEGORIES, ORNAMENTS, ORNAMENT_LABELS, WEEKDAYS, nextDates, occasionOn,
  type Occasion, type OccasionSchedule,
} from "@rasd/schemas";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { api, errorText } from "../../../lib/api";
import { ar } from "../../../lib/format";
import { gregorianText, hijriText } from "../../../lib/identity/dates";
import { Choice, ColorPicker, PictureField } from "../../identity/controls";
import { OccasionBanner } from "../../identity/hero";
import { Dialog } from "../dialog";
import { useToast } from "../toast";
import type { AdminData } from "./identity-admin";

type Draft = Omit<Occasion, "id" | "updatedAt"> & { id: string | null; updatedAt?: string };
const NEW: Draft = {
  id: null, name: "", category: "professional", schedule: { type: "gregorian", start: { month: 1, day: 1 }, end: { month: 1, day: 1 }, year: null }, shiftDays: 0, mode: "auto",
  priority: 60, phrase: "", primary: "#0f6068", secondary: "#d8b866", ornament: "stars", coverId: null, logoId: null,
};
const MODES = [{ key: "auto", label: "تلقائي" }, { key: "on", label: "ظاهرة الآن" }, { key: "off", label: "متوقفة" }] as const;

/** المناسبات: the register by kind, each with its next dates, and today's. */
export function OccasionsTab({ data, onSaved }: { data: AdminData; onSaved: () => Promise<void> }) {
  const { occasions, years, today } = data;
  const [editing, setEditing] = useState<Draft | null>(null);
  const active = useMemo(() => occasionOn(occasions, today, years)?.occasion.id, [occasions, today, years]);
  const dates = useMemo(() => new Map(occasions.map(item => [item.id, nextDates(item, today, years)])), [occasions, today, years]);
  const when = (item: Occasion) => {
    if (item.id === active) return "ظاهرة اليوم";
    if (item.mode === "off") return "متوقفة";
    if (item.mode === "on") return "مفعّلة يدوياً";
    const next = dates.get(item.id);
    return next ? `${hijriText(next.start)} · ${gregorianText(next.start)}` : "لا موعد لها في التقويم بعد";
  };
  return (
    <>
      <div className="lead-head">
        <p className="muted">تظهر المناسبة في الواجهة الرئيسية وحدها، ثم تعود الهوية الأساسية تلقائياً.</p>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(NEW)}><Plus aria-hidden />مناسبة جديدة</button>
      </div>
      {OCCASION_CATEGORIES.map(category => {
        const items = occasions.filter(item => item.category === category.key);
        if (!items.length) return null;
        return (
          <section key={category.key} className="lead-box">
            <h2>{category.label}</h2>
            {category.key === "professional" && <p className="adm-note">سجل أولي مقترح: تحقّقي من المسمى والتاريخ واعتماد المناسبة لدى الجهة المختصة، ثم حوّليها إلى «تلقائي».</p>}
            <ul className="adm-list">
              {items.map(item => (
                <li key={item.id}>
                  <button type="button" className="adm-item" onClick={() => setEditing(item)}>
                    <i style={{ background: `linear-gradient(135deg, ${item.primary} 62%, ${item.secondary} 62%)` }} aria-hidden />
                    <span className="adm-item-text"><b>{item.name}</b><small>{when(item)}</small></span>
                    {item.id === active ? <span className="pill pill-ok">اليوم</span> : item.mode === "off" ? <span className="pill">متوقفة</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {editing && <OccasionDialog key={editing.id ?? editing.name} start={editing} data={data} onCopy={setEditing} onClose={() => setEditing(null)} onSaved={onSaved} />}
    </>
  );
}

function OccasionDialog({ start, data, onCopy, onClose, onSaved }: { start: Draft; data: AdminData; onCopy: (draft: Draft) => void; onClose: () => void; onSaved: () => Promise<void> }) {
  const toast = useToast();
  const [draft, setDraft] = useState(start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (parts: Partial<Draft>) => setDraft(now => ({ ...now, ...parts }));
  const next = useMemo(() => nextDates(draft, data.today, data.years), [draft, data.today, data.years]);

  const run = async (job: () => Promise<unknown>, done: string, undo?: () => void) => {
    setBusy(true);
    setError("");
    try { await job(); await onSaved(); toast(done, undo && { label: "تراجع", run: undo }); onClose(); } catch (reason) { setError(errorText(reason)); setBusy(false); }
  };
  const save = () => {
    const { id, updatedAt, ...body } = draft;
    void run(() => (id ? api.patch(`/district/occasions/${id}`, { ...body, expectedUpdatedAt: updatedAt }) : api.post("/district/occasions", body)), "حُفظت المناسبة");
  };
  const remove = () => void run(() => api.del(`/district/occasions/${draft.id}`), "حُذفت المناسبة",
    () => void api.post(`/district/occasions/${draft.id}/restore`).then(onSaved).catch(reason => toast(errorText(reason))));

  return (
    <Dialog title={draft.id ? draft.name || "مناسبة" : "مناسبة جديدة"} onClose={onClose} footer={<>
      {draft.id && <button className="btn btn-ghost btn-icon fb-danger" onClick={remove} disabled={busy} aria-label="حذف المناسبة" title="حذف"><Trash2 aria-hidden /></button>}
      {draft.id && <button className="btn btn-secondary" onClick={() => onCopy({ ...draft, id: null, updatedAt: undefined, name: `${draft.name} (نسخة)`, mode: "off" })} disabled={busy}><Copy aria-hidden />نسخة</button>}
      <button className="btn btn-primary" onClick={save} disabled={busy || !draft.name.trim()}>{busy && <span className="spinner spinner-light" />}حفظ</button>
    </>}>
      <OccasionBanner occasion={{ ...draft, name: draft.name || "اسم المناسبة" }}><p className="hero-date"><span>معاينة</span></p></OccasionBanner>
      <div className="field"><label className="field-label" htmlFor="occ-name">الاسم</label><input id="occ-name" className="input" value={draft.name} maxLength={120} onChange={event => set({ name: event.target.value })} /></div>
      <div className="field"><label className="field-label" htmlFor="occ-phrase">العبارة</label><textarea id="occ-phrase" className="input card-ed-box" rows={2} maxLength={240} value={draft.phrase} onChange={event => set({ phrase: event.target.value })} /></div>
      <Choice label="الظهور" value={draft.mode} options={MODES} onChange={mode => set({ mode })} />
      <ScheduleFields schedule={draft.schedule} onChange={schedule => set({ schedule })} />
      <p className="adm-note">{next ? <>الموعد القادم: {hijriText(next.start)} (<bdi dir="ltr">{gregorianText(next.start)}</bdi>){next.end !== next.start && <> إلى {hijriText(next.end)} (<bdi dir="ltr">{gregorianText(next.end)}</bdi>)</>}</> : "لا موعد قادم لها خلال سنة حسب هذا الاختيار والتقويم الدراسي."}</p>
      <div className="adm-dates">
        <div className="field"><label className="field-label" htmlFor="occ-shift">حسب الإعلان الرسمي</label>
          <select id="occ-shift" className="input" value={draft.shiftDays} onChange={event => set({ shiftDays: Number(event.target.value) })}>
            {[-3, -2, -1, 0, 1, 2, 3].map(days => <option key={days} value={days}>{days === 0 ? "كما في التقويم" : `${days < 0 ? "تقديم" : "تأخير"} ${ar(Math.abs(days))} يوم`}</option>)}
          </select></div>
        <div className="field"><label className="field-label" htmlFor="occ-priority">الأولوية (١–١٠٠)</label><input id="occ-priority" className="input" type="number" min={1} max={100} value={draft.priority} onChange={event => set({ priority: Number(event.target.value) })} /></div>
        <div className="field"><label className="field-label" htmlFor="occ-category">النوع</label>
          <select id="occ-category" className="input" value={draft.category} onChange={event => set({ category: event.target.value as Draft["category"] })}>{OCCASION_CATEGORIES.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></div>
      </div>
      <small className="field-hint">عند تزامن مناسبتين تظهر الأعلى أولوية.</small>
      <div className="app-two">
        <ColorPicker label="اللون" value={draft.primary} onChange={primary => set({ primary })} />
        <ColorPicker label="اللون الثانوي" value={draft.secondary} colors={["#d8b866", "#c9a75a", "#8fd0c8", "#9cc7ea", "#e0bd85", "#f6d27d"]} onChange={secondary => set({ secondary })} />
      </div>
      <div className="field"><label className="field-label" htmlFor="occ-ornament">الزخرفة</label>
        <select id="occ-ornament" className="input" value={draft.ornament} onChange={event => set({ ornament: event.target.value as Draft["ornament"] })}>{ORNAMENTS.map(item => <option key={item} value={item}>{ORNAMENT_LABELS[item]}</option>)}</select></div>
      <div className="app-two">
        <PictureField label="صورة الغلاف" hint="اختيارية، مكان الزخرفة." purpose="occasion" platform wide imageId={draft.coverId} onChange={coverId => set({ coverId })} />
        <PictureField label="شعار المناسبة الرسمي" hint="ارفعي المعتمد من الجهة المختصة." purpose="occasion" platform transparent imageId={draft.logoId} onChange={logoId => set({ logoId })} />
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </Dialog>
  );
}

const TYPES = [{ key: "hijri", label: "هجري" }, { key: "gregorian", label: "ميلادي" }, { key: "weekday", label: "يوم من الشهر" }, { key: "academic", label: "التقويم الدراسي" }] as const;
const START: Record<OccasionSchedule["type"], OccasionSchedule> = {
  hijri: { type: "hijri", start: { month: 1, day: 1 }, end: { month: 1, day: 1 }, year: null }, gregorian: { type: "gregorian", start: { month: 1, day: 1 }, end: { month: 1, day: 1 }, year: null },
  weekday: { type: "weekday", month: 11, nth: 2, weekday: 4, days: 1 }, academic: { type: "academic", moment: "yearStart", days: 7 },
};

function ScheduleFields({ schedule, onChange }: { schedule: OccasionSchedule; onChange: (schedule: OccasionSchedule) => void }) {
  const number = (label: string, value: number, min: number, max: number, set: (value: number) => void) => (
    <div className="field"><label className="field-label">{label}<input className="input" type="number" min={min} max={max} value={value || ""} onChange={event => set(Number(event.target.value))} /></label></div>
  );
  const months = (type: "hijri" | "gregorian") => (type === "hijri" ? HIJRI_MONTHS : GREGORIAN_MONTHS);
  const select = (label: string, value: string | number, options: readonly (readonly [string | number, string])[], set: (value: string) => void) => (
    <div className="field"><label className="field-label">{label}<select className="input" value={value} onChange={event => set(event.target.value)}>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label></div>
  );
  return (
    <div className="adm">
      <Choice label="التقويم" value={schedule.type} options={TYPES} onChange={type => onChange(START[type])} />
      {(schedule.type === "hijri" || schedule.type === "gregorian") && (
        <>
          {(["start", "end"] as const).map(edge => (
            <div key={edge} className="adm-dates">
              {number(edge === "start" ? "من يوم" : "إلى يوم", schedule[edge].day, 1, schedule.type === "hijri" ? 30 : 31, day => onChange({ ...schedule, [edge]: { ...schedule[edge], day } }))}
              {select("الشهر", schedule[edge].month, months(schedule.type).map((name, index) => [index + 1, name] as const), month => onChange({ ...schedule, [edge]: { ...schedule[edge], month: Number(month) }, ...(edge === "start" ? { end: { ...schedule.end, month: Number(month) } } : {}) }))}
            </div>
          ))}
          <div className="adm-dates">
            {select("التكرار", schedule.year === null ? "yearly" : "once", [["yearly", "كل سنة"], ["once", "مرة واحدة"]], value => onChange({ ...schedule, year: value === "yearly" ? null : schedule.type === "hijri" ? 1448 : 2027 }))}
            {schedule.year !== null && number("السنة", schedule.year, schedule.type === "hijri" ? 1400 : 2020, schedule.type === "hijri" ? 1600 : 2200, year => onChange({ ...schedule, year }))}
          </div>
        </>
      )}
      {schedule.type === "weekday" && (
        <div className="adm-dates">
          {select("الترتيب", schedule.nth, [[1, "الأول"], [2, "الثاني"], [3, "الثالث"], [4, "الرابع"]], nth => onChange({ ...schedule, nth: Number(nth) }))}
          {select("اليوم", schedule.weekday, WEEKDAYS.map((name, index) => [index, name] as const), weekday => onChange({ ...schedule, weekday: Number(weekday) }))}
          {select("الشهر", schedule.month, GREGORIAN_MONTHS.map((name, index) => [index + 1, name] as const), month => onChange({ ...schedule, month: Number(month) }))}
          {number("عدد الأيام", schedule.days, 1, 60, days => onChange({ ...schedule, days }))}
        </div>
      )}
      {schedule.type === "academic" && (
        <div className="adm-dates">
          {select("الموعد", schedule.moment, ACADEMIC_MOMENTS.map(item => [item.key, item.label] as const), moment => onChange({ ...schedule, moment: moment as typeof schedule.moment }))}
          {number("عدد الأيام", schedule.days, 1, 60, days => onChange({ ...schedule, days }))}
        </div>
      )}
    </div>
  );
}
