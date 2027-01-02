"use client";

import {
  BACKGROUNDS, CALENDAR_EVENTS, COLOR_THEMES, FOLDER_ICONS, type AcademicYear, type AdminAccount, type DateRange, type Institution, type Library, type Occasion, type Phrases,
} from "@rasd/schemas";
import { Check, CircleAlert, Plus, RefreshCw, Trash2 } from "lucide-react";
import { ReactNode, useCallback, useEffect, useState } from "react";
import { api, errorText, redirectIfSignedOut } from "../../../lib/api";
import { ColorPicker, PictureField, Switch } from "../../identity/controls";
import { ICONS } from "../../identity/icons";
import { LetterheadView } from "../../identity/letterhead";
import { useIdentity } from "../../identity/provider";
import { ConfirmDialog } from "../dialog";
import { useHead } from "../session";
import { useToast } from "../toast";
import { OccasionsTab } from "./occasions-tab";

export type AdminData = { today: string; institution: Institution; phrases: Phrases; library: Library; years: AcademicYear[]; occasions: Occasion[]; accounts: AdminAccount[] };
const TABS = [["letterhead", "الكليشة والشعارات"], ["occasions", "المناسبات"], ["calendar", "التقويم الدراسي"], ["phrases", "العبارات"], ["library", "المكتبة الجاهزة"], ["accounts", "مسؤولو النظام"]] as const;

/** إدارة الهوية (مسؤول النظام): the institution's identity, the occasions, the school calendar and the ready-made library. */
export function IdentityAdmin() {
  const { reload } = useIdentity();
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("letterhead");
  const load = useCallback(async () => {
    try { setData(await api.get<AdminData>("/district/identity")); setError(""); } catch (reason) { if (!redirectIfSignedOut(reason)) setError(errorText(reason)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  /** After a change: this page and what every page shows. */
  const refresh = useCallback(async () => { await Promise.all([load(), reload().catch(() => {})]); }, [load, reload]);

  return (
    <div className="d-page">
      <header className="d-page-head"><h1>إدارة الهوية</h1></header>
      {error && !data ? (
        <div className="empty"><CircleAlert /><b>تعذّر فتح الصفحة</b><span>{error}</span><button className="btn btn-primary" onClick={() => void load()}><RefreshCw /> إعادة المحاولة</button></div>
      ) : !data ? <i className="skeleton" style={{ height: 320 }} aria-label="جارٍ التحميل" /> : (
        <>
          <div className="adm-tabs" role="tablist">
            {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "is-active" : ""} onClick={() => setTab(key)}>{label}</button>)}
          </div>
          <div className="adm" role="tabpanel">
            {tab === "letterhead" && <LetterheadTab institution={data.institution} onSaved={refresh} />}
            {tab === "occasions" && <OccasionsTab data={data} onSaved={refresh} />}
            {tab === "calendar" && <CalendarTab years={data.years} onSaved={refresh} />}
            {tab === "phrases" && <PhrasesTab phrases={data.phrases} onSaved={refresh} />}
            {tab === "library" && <LibraryTab library={data.library} onSaved={refresh} />}
            {tab === "accounts" && <AccountsTab accounts={data.accounts} onSaved={refresh} />}
          </div>
        </>
      )}
    </div>
  );
}

/** Runs a save with its spinner, message and error. */
function useSave(onSaved: () => Promise<void>) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (job: () => Promise<unknown>, done = "حُفظ") => {
    setBusy(true);
    setError("");
    try { await job(); await onSaved(); toast(done); return true; } catch (reason) { setError(errorText(reason)); return false; } finally { setBusy(false); }
  };
  return { busy, error, save };
}
const SaveRow = ({ busy, error, disabled, onSave, children }: { busy: boolean; error: string; disabled?: boolean; onSave: () => void; children?: ReactNode }) => (
  <>
    {error && <p className="field-error" role="alert">{error}</p>}
    <div className="adm-actions"><button type="button" className="btn btn-primary" onClick={onSave} disabled={busy || disabled}>{busy ? <span className="spinner spinner-light" /> : <Check aria-hidden />}حفظ</button>{children}</div>
  </>
);

// ───────── الكليشة والشعارات ─────────
function LetterheadTab({ institution, onSaved }: { institution: Institution; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState(institution);
  const { busy, error, save } = useSave(onSaved);
  useEffect(() => { setDraft(institution); }, [institution]);
  const line = (index: number, value: string) => setDraft(now => ({ ...now, lines: now.lines.map((item, at) => (at === index ? value : item)) }));
  // A new logo is public only once it is saved, so the preview of the letterhead uses the saved ones.
  return (
    <section className="card adm">
      <LetterheadView institution={{ ...institution, lines: draft.lines }} />
      <div className="field">
        <span className="field-label">أسطر الكليشة</span>
        <div className="adm-lines">
          {draft.lines.map((value, index) => (
            <div key={index} className="adm-line">
              <input className="input" value={value} maxLength={90} aria-label={`السطر ${index + 1}`} onChange={event => line(index, event.target.value)} />
              <button type="button" className="btn btn-ghost btn-icon fb-danger" disabled={draft.lines.length === 1} aria-label="حذف السطر" onClick={() => setDraft(now => ({ ...now, lines: now.lines.filter((_, at) => at !== index) }))}><Trash2 aria-hidden /></button>
            </div>
          ))}
          {draft.lines.length < 7 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(now => ({ ...now, lines: [...now.lines, ""] }))}><Plus aria-hidden />سطر</button>}
        </div>
        <small className="field-hint">السطر الأخير هو اسم النطاق، ويظهر أيضاً في بطاقة كل عضوة.</small>
      </div>
      <div className="app-two">
        <PictureField label="شعار وزارة التعليم" hint="بدون صورة يظهر الشعار المنشور في موقع الوزارة." purpose="logo" platform transparent imageId={draft.ministryLogoId} onChange={ministryLogoId => setDraft(now => ({ ...now, ministryLogoId }))} />
        <PictureField label="شعار منصة رَصد" hint="بدون صورة يظهر الشعار الحالي." purpose="logo" platform transparent imageId={draft.platformLogoId} onChange={platformLogoId => setDraft(now => ({ ...now, platformLogoId }))} />
      </div>
      <SaveRow busy={busy} error={error} disabled={JSON.stringify(draft) === JSON.stringify(institution)} onSave={() => void save(() => api.patch("/district/identity", draft), "تحدّثت الترويسة عند الجميع")} />
    </section>
  );
}

// ───────── التقويم الدراسي ─────────
type YearDraft = Omit<AcademicYear, "id"> & { id: string | null };
const NEW_YEAR: YearDraft = { id: null, hijri: "", gregorian: "", terms: [{ label: "الفصل الدراسي الأول", start: "", end: "" }, { label: "الفصل الدراسي الثاني", start: "", end: "" }], holidays: [], events: [] };

function CalendarTab({ years, onSaved }: { years: AcademicYear[]; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<YearDraft>(years[0] ?? NEW_YEAR);
  const [removing, setRemoving] = useState(false);
  const { busy, error, save } = useSave(onSaved);
  const pick = (id: string) => setDraft(years.find(year => year.id === id) ?? NEW_YEAR);
  const submit = () => void save(async () => {
    const { id, ...body } = draft;
    setDraft(id ? await api.patch<AcademicYear>(`/district/years/${id}`, body) : await api.post<AcademicYear>("/district/years", body));
  }, "حُفظ التقويم");
  const ranges = (key: "terms" | "holidays", title: string, add: string) => (
    <div>
      <h3>{title}</h3>
      {draft[key].map((range, index) => (
        <RangeRow key={index} range={range} onChange={next => setDraft(now => ({ ...now, [key]: now[key].map((item, at) => (at === index ? next : item)) }))}
          onRemove={() => setDraft(now => ({ ...now, [key]: now[key].filter((_, at) => at !== index) }))} />
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(now => ({ ...now, [key]: [...now[key], { label: "", start: "", end: "" }] }))}><Plus aria-hidden />{add}</button>
    </div>
  );
  return (
    <section className="card adm">
      <p className="adm-note">منه يُحسب الفصل ورقم الأسبوع والإجازات ومناسبات العام الدراسي. الأسبوع الذي كله إجازة لا يُحسب. أضيفي مواعيد الاختبارات و«نافس» وإعلان النتائج عند اعتمادها.</p>
      <div className="adm-dates">
        <div className="field">
          <label className="field-label" htmlFor="year-pick">العام</label>
          <select id="year-pick" className="input" value={draft.id ?? ""} onChange={event => pick(event.target.value)}>
            {years.map(year => <option key={year.id} value={year.id}>{year.hijri} / {year.gregorian}</option>)}
            <option value="">عام دراسي جديد</option>
          </select>
        </div>
        <div className="field"><label className="field-label" htmlFor="year-hijri">بالهجري</label><input id="year-hijri" className="input" dir="ltr" value={draft.hijri} placeholder="1449-1450" onChange={event => setDraft(now => ({ ...now, hijri: event.target.value }))} /></div>
        <div className="field"><label className="field-label" htmlFor="year-gregorian">بالميلادي</label><input id="year-gregorian" className="input" dir="ltr" value={draft.gregorian} placeholder="2027-2028" onChange={event => setDraft(now => ({ ...now, gregorian: event.target.value }))} /></div>
      </div>
      {ranges("terms", "الفصول الدراسية", "فصل")}
      {ranges("holidays", "الإجازات", "إجازة")}
      <div>
        <h3>مواعيد أخرى</h3>
        {draft.events.map((event, index) => (
          <div key={index} className="adm-row">
            <select className="input" value={event.kind} aria-label="الموعد" onChange={change => setDraft(now => ({ ...now, events: now.events.map((item, at) => (at === index ? { ...item, kind: change.target.value as typeof item.kind } : item)) }))}>
              {CALENDAR_EVENTS.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
            <DateCells start={event.start} end={event.end} onChange={dates => setDraft(now => ({ ...now, events: now.events.map((item, at) => (at === index ? { ...item, ...dates } : item)) }))} />
            <button type="button" className="btn btn-ghost btn-icon fb-danger" aria-label="حذف الموعد" onClick={() => setDraft(now => ({ ...now, events: now.events.filter((_, at) => at !== index) }))}><Trash2 aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(now => ({ ...now, events: [...now.events, { kind: "finals", start: "", end: "" }] }))}><Plus aria-hidden />موعد</button>
      </div>
      <SaveRow busy={busy} error={error} onSave={submit}>{draft.id && years.length > 1 && <button type="button" className="btn btn-danger" onClick={() => setRemoving(true)}>حذف العام</button>}</SaveRow>
      {removing && <ConfirmDialog title="حذف العام الدراسي؟" description={`لن يظهر الفصل والأسبوع والإجازات لعام ${draft.hijri}.`} confirmLabel="حذف" danger onClose={() => setRemoving(false)}
        onConfirm={async () => { await api.del(`/district/years/${draft.id}`); setDraft(years.find(year => year.id !== draft.id) ?? NEW_YEAR); await onSaved(); }} />}
    </section>
  );
}
function DateCells({ start, end, onChange }: { start: string; end: string; onChange: (dates: { start: string; end: string }) => void }) {
  // Most periods are typed start first: an empty or earlier end follows it.
  return (
    <>
      <input type="date" className="input" aria-label="من" value={start} onChange={event => onChange({ start: event.target.value, end: !end || end < event.target.value ? event.target.value : end })} />
      <input type="date" className="input" aria-label="إلى" value={end} min={start || undefined} onChange={event => onChange({ start, end: event.target.value })} />
    </>
  );
}
function RangeRow({ range, onChange, onRemove }: { range: DateRange; onChange: (range: DateRange) => void; onRemove: () => void }) {
  return (
    <div className="adm-row">
      <input className="input" value={range.label} aria-label="الاسم" placeholder="الاسم" maxLength={80} onChange={event => onChange({ ...range, label: event.target.value })} />
      <DateCells start={range.start} end={range.end} onChange={dates => onChange({ ...range, ...dates })} />
      <button type="button" className="btn btn-ghost btn-icon fb-danger" aria-label={`حذف ${range.label}`} onClick={onRemove}><Trash2 aria-hidden /></button>
    </div>
  );
}

// ───────── العبارات ─────────
function PhrasesTab({ phrases, onSaved }: { phrases: Phrases; onSaved: () => Promise<void> }) {
  const textOf = (value: Phrases) => ({ morning: value.morning.join("\n"), evening: value.evening.join("\n"), quotes: value.quotes.join("\n") });
  const [draft, setDraft] = useState(textOf(phrases));
  const { busy, error, save } = useSave(onSaved);
  const lines = (text: string) => text.split("\n").map(item => item.trim()).filter(Boolean);
  const box = (key: keyof Phrases, label: string, rows: number) => (
    <div className="field"><label className="field-label" htmlFor={`phrases-${key}`}>{label}</label><textarea id={`phrases-${key}`} className="input" rows={rows} value={draft[key]} onChange={event => setDraft(now => ({ ...now, [key]: event.target.value }))} /></div>
  );
  return (
    <section className="card adm">
      <p className="adm-note">عبارة في كل سطر، وتتغيّر كل يوم. كل عضوة تستطيع إيقافها من مظهرها. عبارات المناسبات تُكتب في «المناسبات».</p>
      <div className="app-two">{box("morning", "الترحيب صباحاً", 5)}{box("evening", "الترحيب مساءً", 5)}</div>
      {box("quotes", "العبارات المهنية", 12)}
      <SaveRow busy={busy} error={error} onSave={() => void save(() => api.patch("/district/identity", { phrases: { morning: lines(draft.morning), evening: lines(draft.evening), quotes: lines(draft.quotes) } }), "حُفظت العبارات")} />
    </section>
  );
}

// ───────── المكتبة ─────────
function LibraryTab({ library, onSaved }: { library: Library; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState(library);
  const [theme, setTheme] = useState({ label: "", primary: "#0f6068", accent: "#8fd0c8" });
  const { busy, error, save } = useSave(onSaved);
  useEffect(() => { setDraft(library); }, [library]);
  const check = (list: "hiddenThemes" | "hiddenBackgrounds" | "hiddenIcons", key: string, label: string, sign?: ReactNode) => (
    <label key={key} className="adm-check">
      <input type="checkbox" checked={!draft[list].includes(key)} onChange={event => setDraft(now => ({ ...now, [list]: event.target.checked ? now[list].filter(item => item !== key) : [...now[list], key] }))} />
      {sign}{label}
    </label>
  );
  return (
    <section className="card adm">
      <p className="adm-note">ما تختاره العضوات عند تخصيص المظهر. إخفاء عنصر لا يغيّر مظهر من اختارته من قبل.</p>
      <h3>الهويات اللونية</h3>
      <div className="adm-checks">{COLOR_THEMES.map(item => check("hiddenThemes", item.key, item.label, <i style={{ background: item.primary }} />))}</div>
      {draft.themes.length > 0 && (
        <ul className="adm-list">{draft.themes.map(item => (
          <li key={item.key} className="adm-item"><i style={{ background: `linear-gradient(135deg, ${item.primary} 60%, ${item.accent} 60%)` }} /><span className="adm-item-text"><b>{item.label}</b></span>
            <button type="button" className="btn btn-ghost btn-icon fb-danger" aria-label={`حذف ${item.label}`} onClick={() => setDraft(now => ({ ...now, themes: now.themes.filter(other => other.key !== item.key) }))}><Trash2 aria-hidden /></button></li>
        ))}</ul>
      )}
      <div className="adm-dates">
        <div className="field"><label className="field-label" htmlFor="theme-name">هوية لونية جديدة</label><input id="theme-name" className="input" value={theme.label} maxLength={60} placeholder="اسمها" onChange={event => setTheme(now => ({ ...now, label: event.target.value }))} /></div>
        <ColorPicker label="الأساسي" value={theme.primary} colors={[]} onChange={primary => setTheme(now => ({ ...now, primary }))} />
        <ColorPicker label="الثانوي" value={theme.accent} colors={[]} onChange={accent => setTheme(now => ({ ...now, accent }))} />
        <button type="button" className="btn btn-secondary" disabled={!theme.label.trim()} onClick={() => {
          setDraft(now => ({ ...now, themes: [...now.themes, { ...theme, key: `x-${Date.now().toString(36)}`, label: theme.label.trim() }] }));
          setTheme(now => ({ ...now, label: "" }));
        }}><Plus aria-hidden />إضافة</button>
      </div>
      <h3>الخلفيات</h3>
      <div className="adm-checks">{BACKGROUNDS.map(item => check("hiddenBackgrounds", item.key, item.label))}</div>
      <div className="app-two">
        {draft.images.map(image => (
          <PictureField key={image.id} label={image.label} purpose="library" platform wide imageId={image.id}
            onChange={id => setDraft(now => ({ ...now, images: id ? now.images.map(item => (item.id === image.id ? { ...item, id } : item)) : now.images.filter(item => item.id !== image.id) }))} />
        ))}
        <PictureField key={draft.images.length} label="خلفية جديدة للمكتبة" purpose="library" platform wide imageId={null}
          onChange={id => { if (id) setDraft(now => ({ ...now, images: [...now.images, { id, label: `خلفية ${now.images.length + 1}` }] })); }} />
      </div>
      <h3>أيقونات المجلدات</h3>
      <div className="adm-checks">{FOLDER_ICONS.filter(icon => icon.key !== "folder").map(icon => { const Icon = ICONS[icon.key]; return check("hiddenIcons", icon.key, icon.label, <Icon aria-hidden />); })}</div>
      <SaveRow busy={busy} error={error} disabled={JSON.stringify(draft) === JSON.stringify(library)} onSave={() => void save(() => api.patch("/district/identity", { library: draft }), "حُفظت المكتبة")} />
    </section>
  );
}

// ───────── مسؤولو النظام ─────────
function AccountsTab({ accounts, onSaved }: { accounts: AdminAccount[]; onSaved: () => Promise<void> }) {
  const head = useHead();
  const { busy, error, save } = useSave(onSaved);
  const admins = accounts.filter(item => item.admin).length;
  return (
    <section className="card adm">
      <p className="adm-note">مسؤول النظام يدير هذه الصفحة فقط. لا يضيف ذلك اطلاعاً على ملفات أي مستخدمة ولا تعديلاً فيها.</p>
      {accounts.map(item => (
        <Switch key={item.id} label={`${item.name}${item.id === head.id ? " (أنتِ)" : ""}`} hint={[item.title || "رئيسة النطاق", item.email].join(" · ")} checked={item.admin} disabled={busy || (item.admin && admins === 1)}
          onChange={admin => void save(() => api.patch(`/district/admins/${item.id}`, { admin }), admin ? "صار مسؤول نظام" : "أُلغيت صلاحية إدارة الهوية")} />
      ))}
      {error && <p className="field-error" role="alert">{error}</p>}
    </section>
  );
}
