"use client";

import {
  BACKGROUNDS, BACKGROUND_CATEGORIES, COLOR_THEMES, DEFAULT_APPEARANCE, DEFAULT_THEME, type Appearance, type ColorTheme, type FolderLayout,
} from "@rasd/schemas";
import { Check, Eye, LayoutGrid, List, LoaderCircle, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { errorText } from "../../lib/api";
import { backdrop } from "../../lib/identity/art";
import { usePicture } from "../../lib/identity/images";
import { contrast, themeOf } from "../../lib/identity/theme";
import { Choice, ColorPicker, PictureField, Range, Switch } from "./controls";
import { FolderArranger } from "./folder-arranger";
import { useIdentity, useNotify } from "./provider";

const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
const keys = Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[];

/** تخصيص المظهر: every change shows on the whole page at once (the preview); nothing is kept until «حفظ». */
export function AppearanceEditor({ folders, schoolFolders = true }: { folders?: FolderLayout; schoolFolders?: boolean }) {
  const { identity, tryOut, saveAppearance, resetAppearance } = useIdentity();
  const notify = useNotify();
  const saved = identity.appearance;
  const { library } = identity;
  const [draft, setDraft] = useState<Appearance>(saved);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const changed = keys.filter(key => differs(draft[key], saved[key]));
  const dirty = changed.length > 0;
  const theme = themeOf(draft, library);

  // The saved look arrived or changed while she had no changes of her own.
  const touched = useRef(false);
  useEffect(() => { if (!touched.current) setDraft(saved); }, [saved]);
  useEffect(() => { tryOut(dirty ? draft : null); }, [draft, dirty, tryOut]);
  useEffect(() => () => tryOut(null), [tryOut]); // leaving without saving: the saved look comes back
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (parts: Partial<Appearance>) => { touched.current = true; setDraft(now => ({ ...now, ...parts })); };
  const background = (parts: Partial<Appearance["background"]>) => set({ background: { ...draft.background, ...parts } });
  const settle = () => { touched.current = false; };

  const save = async () => {
    setBusy(true);
    try {
      await saveAppearance(Object.fromEntries(changed.map(key => [key, draft[key]])));
      settle();
      notify("حُفظ مظهرك");
    } catch (error) { notify(errorText(error), "error"); } finally { setBusy(false); }
  };
  const reset = async () => {
    setBusy(true);
    setAsking(false);
    try {
      await resetAppearance();
      settle();
      setDraft(DEFAULT_APPEARANCE);
      notify("عاد المظهر الافتراضي");
    } catch (error) { notify(errorText(error), "error"); } finally { setBusy(false); }
  };

  const themes = useMemo(() => [DEFAULT_THEME, ...COLOR_THEMES.filter(item => !library.hiddenThemes.includes(item.key)), ...library.themes], [library]);
  const backgrounds = BACKGROUNDS.filter(item => !library.hiddenBackgrounds.includes(item.key));
  const isDefault = !differs(draft, DEFAULT_APPEARANCE);

  return (
    <div className="app-ed">
      <Section title="الألوان" open>
        <div className="app-themes" role="group" aria-label="الهويات اللونية">
          {themes.map(item => <ThemeTile key={item.key} theme={item} on={draft.theme === item.key} onPick={() => set({ theme: item.key, primary: null, accent: null })} />)}
        </div>
        <div className="app-two">
          <ColorPicker label="اللون الأساسي" value={theme.primary} colors={[]} onChange={primary => set({ theme: "custom", primary, accent: draft.accent ?? theme.accent })} />
          <ColorPicker label="اللون الثانوي" value={theme.accent} colors={[]} onChange={accent => set(draft.theme === "default" ? { theme: "custom", primary: theme.primary, accent } : { accent })} />
        </div>
        {contrast(theme.primary, "#ffffff") < 4.5 && theme.key !== "default" && (
          <p className="field-hint">اللون الأساسي فاتح: نستخدم درجة أغمق منه في الأزرار والنصوص لتبقى واضحة.</p>
        )}
      </Section>

      <Section title="الخلفية" open>
        <div className="app-backs" role="group" aria-label="الخلفيات الجاهزة">
          <button type="button" className={`app-back${draft.background.kind === "none" ? " is-on" : ""}`} aria-pressed={draft.background.kind === "none"} onClick={() => background({ kind: "none" })}>
            <span /><small>بدون</small>
          </button>
          {BACKGROUND_CATEGORIES.flatMap(category => backgrounds.filter(item => item.category === category.key).map(item => {
            const on = draft.background.kind === "preset" && draft.background.preset === item.key;
            return (
              <button key={item.key} type="button" className={`app-back${on ? " is-on" : ""}`} aria-pressed={on} title={category.label} onClick={() => background({ kind: "preset", preset: item.key })}>
                <span><i style={{ ...backdrop(item.key, theme.primary, theme.accent), ...(item.key === "palms" ? { backgroundSize: "420px auto" } : {}) }} /></span><small>{item.label}</small>
              </button>
            );
          }))}
          {library.images.map(image => (
            <LibraryImage key={image.id} id={image.id} label={image.label} on={draft.background.kind === "image" && draft.background.imageId === image.id} onPick={() => background({ kind: "image", imageId: image.id })} />
          ))}
        </div>
        <PictureField label="خلفية خاصة بك" hint="تظهر خلف الصفحات بهدوء، ولا يراها غيرك." wide purpose="background"
          imageId={draft.background.kind === "image" && !library.images.some(image => image.id === draft.background.imageId) ? draft.background.imageId : null}
          onChange={id => background(id ? { kind: "image", imageId: id } : { kind: "none", imageId: null })} />
        {draft.background.kind !== "none" && (
          <div className="app-two">
            <Range label="شفافية الخلفية" value={draft.background.opacity} min={10} max={100} onChange={opacity => background({ opacity })} low="شفافة" high="ظاهرة" />
            <Range label="سطوع الخلفية" value={draft.background.brightness} min={50} max={150} onChange={brightness => background({ brightness })} low="أهدأ" high="أسطع" />
          </div>
        )}
      </Section>

      <Section title="الخط والوضع" open>
        <Choice label="الوضع" value={draft.mode} onChange={mode => set({ mode })} options={[
          { key: "light", label: "فاتح", icon: <Sun aria-hidden /> }, { key: "dark", label: "داكن", icon: <Moon aria-hidden /> }, { key: "system", label: "مثل الجهاز", icon: <Monitor aria-hidden /> },
        ]} />
        <Choice label="حجم الخط" value={draft.font} onChange={font => set({ font })} options={[
          { key: "s", label: "صغير" }, { key: "m", label: "عادي" }, { key: "l", label: "كبير" }, { key: "xl", label: "أكبر" },
        ]} />
      </Section>

      {folders && (
        <Section title="المجلدات والأيقونات">
          <FolderView value={draft} onChange={set} />
          <p className="field-hint">يتغيّر الشكل والترتيب عندك فقط. أسماء المجلدات وملفاتها وروابطها تبقى كما هي.</p>
          <FolderArranger layout={folders} scope="member" value={draft} library={library} onChange={set} />
          {schoolFolders && folders.school.length > 0 && (
            <>
              <h3 className="app-sub">مجلدات المدارس</h3>
              <FolderArranger layout={folders} scope="school" value={draft} library={library} onChange={set} />
            </>
          )}
        </Section>
      )}

      <Section title="الترحيب والعبارات">
        <Switch label="عبارات الترحيب" hint="مثل: صباح الإنجاز" checked={draft.greeting} onChange={greeting => set({ greeting })} />
        <Switch label="العبارات المهنية" hint="عبارة جديدة كل يوم في الواجهة الرئيسية" checked={draft.quotes} onChange={quotes => set({ quotes })} />
      </Section>

      <div className="app-reset">
        {asking ? (
          <>
            <span>نعيد الألوان والخلفية والخط وشكل المجلدات كما كانت؟ بياناتك وملفاتك لا تتغيّر.</span>
            <button type="button" className="btn btn-primary" onClick={() => void reset()} disabled={busy}>نعم، أعيديها</button>
            <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>إلغاء</button>
          </>
        ) : <button type="button" className="btn btn-secondary" onClick={() => setAsking(true)} disabled={busy || (isDefault && !dirty)}><RotateCcw aria-hidden />استعادة المظهر الافتراضي</button>}
      </div>

      {dirty && (
        <div className="app-bar" role="status">
          <span><Eye aria-hidden />معاينة — لم تُحفظ بعد</span>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={busy}>{busy ? <LoaderCircle className="fb-spin" aria-hidden /> : <Check aria-hidden />}حفظ</button>
          <button type="button" className="btn btn-secondary" onClick={() => { settle(); setDraft(saved); }} disabled={busy}>تراجع</button>
        </div>
      )}
    </div>
  );
}

/** List or squares, and the size of the cards. Also above the folders in ملفاتي. */
export function FolderView({ value, onChange }: { value: Pick<Appearance, "folderView" | "cardSize">; onChange: (parts: Partial<Appearance>) => void }) {
  return (
    <div className="app-two">
      <Choice label="عرض المجلدات" value={value.folderView} onChange={folderView => onChange({ folderView })}
        options={[{ key: "grid", label: "مربعات", icon: <LayoutGrid aria-hidden /> }, { key: "list", label: "قائمة", icon: <List aria-hidden /> }]} />
      <Choice label="حجم البطاقات" value={value.cardSize} onChange={cardSize => onChange({ cardSize })} options={[{ key: "s", label: "صغير" }, { key: "m", label: "متوسط" }, { key: "l", label: "كبير" }]} />
    </div>
  );
}

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return <details className="card app-sec" open={open}><summary>{title}</summary><div className="app-sec-body">{children}</div></details>;
}

function ThemeTile({ theme, on, onPick }: { theme: ColorTheme; on: boolean; onPick: () => void }) {
  return (
    <button type="button" className={`app-theme${on ? " is-on" : ""}`} aria-pressed={on} onClick={onPick}>
      <span aria-hidden style={{ background: `linear-gradient(135deg, ${theme.primary} 0 58%, ${theme.accent} 58% 82%, ${theme.tint ?? "#ffffff"} 82%)` }}>{on && <Check />}</span>
      <small>{theme.label}</small>
    </button>
  );
}

function LibraryImage({ id, label, on, onPick }: { id: string; label: string; on: boolean; onPick: () => void }) {
  const picture = usePicture(id);
  return (
    <button type="button" className={`app-back${on ? " is-on" : ""}`} aria-pressed={on} onClick={onPick}>
      <span>{picture && <img src={picture} alt="" />}</span><small>{label}</small>
    </button>
  );
}
