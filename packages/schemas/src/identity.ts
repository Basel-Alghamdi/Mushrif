// الهوية البصرية — three independent layers (shared by the API, which checks and stores them, and the web app, which draws them):
//   1. المؤسسية  the ministry letterhead and logos: the same for everyone, changed by the platform admin only
//   2. الشخصية   each user's own look (Appearance) and professional card: hers only, never another user's or the institution's
//   3. الموسمية  occasions (national, religious, academic…) shown in the home banner only, by date
// Nothing here rates, ranks or compares members.

// ───────────── 1. المؤسسية ─────────────
/** الكليشة الرسمية. The last line is the scope's name («النطاق التاسع»), also shown on every professional card. */
export const DEFAULT_LETTERHEAD = [
  "المملكة العربية السعودية", "وزارة التعليم", "الإدارة العامة للتعليم بمنطقة الرياض", "قسم الإدارة المدرسية", "النطاق التاسع",
];
export const scopeNameOf = (lines: readonly string[]) => lines[lines.length - 1] ?? "";

export type Institution = { lines: string[]; ministryLogoId: string | null; platformLogoId: string | null };
/** رؤية النطاق ورسالته وقيمه (the leadership page). */
export type Statement = { vision: string; mission: string; values: string };

// ───────────── 2. الشخصية ─────────────
/** `primary` carries white text on buttons; `accent` is the secondary colour; `tint` colours the page behind the cards. */
export type ColorTheme = { key: string; label: string; primary: string; accent: string; tint?: string };

/** The platform's own colours: what everyone has until she chooses. */
export const DEFAULT_THEME: ColorTheme = { key: "default", label: "ألوان رَصد", primary: "#009688", accent: "#80d5cb" };
export const COLOR_THEMES: readonly ColorTheme[] = [
  { key: "petrol", label: "الأخضر البترولي", primary: "#0f6068", accent: "#5fb0b7" },
  { key: "emerald", label: "الأخضر الزمردي", primary: "#04785a", accent: "#57c79f" },
  { key: "olive", label: "الأخضر الزيتي", primary: "#66702a", accent: "#b3b96a" },
  { key: "royal", label: "الأزرق الملكي", primary: "#2450b2", accent: "#86a6ee" },
  { key: "navy", label: "الكحلي", primary: "#1f3157", accent: "#8fa3c9" },
  { key: "violet", label: "البنفسجي الهادئ", primary: "#6a54a3", accent: "#b9a9dd" },
  { key: "gold", label: "الذهبي المطفي", primary: "#86682a", accent: "#cfb26c" },
  { key: "beige", label: "البيج", primary: "#7b6549", accent: "#d3bf9f", tint: "#f5efe5" },
  { key: "cream", label: "السكري", primary: "#84693c", accent: "#e4d3a8", tint: "#faf5e8" },
  { key: "pearl", label: "الأبيض اللؤلؤي", primary: "#566673", accent: "#b9c5ce", tint: "#fafafa" },
  { key: "rose", label: "الوردي الهادئ", primary: "#a04a6a", accent: "#e0a9bd" },
  { key: "charcoal", label: "الرمادي الفحمي", primary: "#414a52", accent: "#a3adb6" },
];

/** The colours offered for folders and school cards (any other colour can be typed). */
export const ITEM_COLORS = ["#0f6068", "#04785a", "#66702a", "#2450b2", "#1f3157", "#6a54a3", "#86682a", "#b45f2b", "#a04a6a", "#9b2f3f", "#566673", "#414a52"] as const;

export const FOLDER_ICONS = [
  { key: "folder", label: "مجلد" }, { key: "folder-open", label: "مجلد مفتوح" }, { key: "book", label: "كتاب" }, { key: "graduation", label: "تخرّج" },
  { key: "school", label: "مدرسة" }, { key: "chart", label: "مؤشرات" }, { key: "target", label: "هدف" }, { key: "calendar", label: "تقويم" },
  { key: "clipboard", label: "تقرير" }, { key: "lightbulb", label: "مبادرة" }, { key: "users", label: "فريق" }, { key: "shield", label: "انضباط" },
  { key: "pen", label: "كتابة" }, { key: "compass", label: "بوصلة" }, { key: "handshake", label: "شراكة" }, { key: "briefcase", label: "عمل" },
  { key: "database", label: "بيانات" }, { key: "presentation", label: "عرض" }, { key: "megaphone", label: "إعلان" }, { key: "leaf", label: "ورقة" },
  { key: "heart", label: "عناية" }, { key: "map", label: "خريطة" }, { key: "archive", label: "أرشيف" }, { key: "file", label: "ملف" },
] as const;
/** رمز مهني instead of a photo on the professional card. */
export const AVATAR_ICONS = ["graduation", "book", "pen", "compass", "lightbulb", "briefcase", "school", "leaf"] as const;

export const BACKGROUND_CATEGORIES = [
  { key: "official", label: "مؤسسية رسمية" }, { key: "geometric", label: "هندسية عصرية" }, { key: "gradient", label: "تدرجات هادئة" },
  { key: "nature", label: "طبيعية بسيطة" }, { key: "architecture", label: "عمارة سعودية" }, { key: "heritage", label: "تراث سعودي" },
  { key: "solid", label: "أحادية اللون" }, { key: "abstract", label: "فنية مجردة" }, { key: "minimal", label: "بسيطة بلا زخارف" },
] as const;
/** Drawn by the web app (lib/identity/art.ts) in the user's own colours: no image to download. */
export const BACKGROUNDS = [
  { key: "dots", label: "نقاط مؤسسية", category: "official" }, { key: "lines", label: "خطوط رسمية", category: "official" },
  { key: "hexagons", label: "سداسيات", category: "geometric" }, { key: "mosaic", label: "فسيفساء", category: "geometric" },
  { key: "dawn", label: "تدرج الفجر", category: "gradient" }, { key: "mist", label: "تدرج الضباب", category: "gradient" },
  { key: "dunes", label: "كثبان", category: "nature" }, { key: "palms", label: "نخيل", category: "nature" },
  { key: "najdi", label: "مثلثات نجدية", category: "architecture" }, { key: "arches", label: "أقواس", category: "architecture" },
  { key: "sadu", label: "سدو", category: "heritage" }, { key: "qatt", label: "قط عسيري", category: "heritage" },
  { key: "solid", label: "لون هادئ", category: "solid" }, { key: "solid-deep", label: "لون أعمق", category: "solid" },
  { key: "waves", label: "أمواج", category: "abstract" }, { key: "shapes", label: "أشكال حرة", category: "abstract" },
  { key: "paper", label: "ورق ناعم", category: "minimal" }, { key: "edge", label: "إطار علوي", category: "minimal" },
] as const;

export type FolderLook = { color?: string; icon?: string };
export type SchoolLook = { color?: string; imageId?: string };
export type Appearance = {
  /** DEFAULT_THEME, a COLOR_THEMES key, a key the admin added (Library.themes), or "custom" (primary/accent below). */
  theme: string;
  primary: string | null;
  accent: string | null;
  background: { kind: "none" | "preset" | "image"; preset: string | null; imageId: string | null; opacity: number; brightness: number };
  mode: "light" | "dark" | "system";
  font: "s" | "m" | "l" | "xl";
  folderView: "grid" | "list";
  cardSize: "s" | "m" | "l";
  /** By folderId(): colour and icon only — names, paths and contents are never touched. */
  folders: Record<string, FolderLook>;
  schools: Record<string, SchoolLook>;
  /** By folderListId(): the keys in the order she sees them (folders not listed follow in their own order). */
  order: Record<string, string[]>;
  /** folderId() of her pinned folders. */
  pins: string[];
  greeting: boolean;
  quotes: boolean;
};

export const DEFAULT_APPEARANCE: Appearance = {
  theme: "default", primary: null, accent: null,
  background: { kind: "none", preset: null, imageId: null, opacity: 60, brightness: 100 },
  mode: "light", font: "m", folderView: "grid", cardSize: "m",
  folders: {}, schools: {}, order: {}, pins: [], greeting: true, quotes: true,
};

type Scope = "member" | "school";
export const folderId = (scope: Scope, key: string) => `${scope}:${key}`;
export const folderListId = (scope: Scope, parent: string | null = null) => (parent ? `${scope}/${parent}` : scope);

/** Her order of a list: the keys she placed, then everything else as it was. Nothing is ever hidden by an old order. */
export function inHerOrder<T extends { key: string }>(items: readonly T[], order: readonly string[] | undefined): T[] {
  if (!order?.length) return [...items];
  const place = new Map(order.map((key, index) => [key, index]));
  return [...items].sort((a, b) => (place.get(a.key) ?? order.length) - (place.get(b.key) ?? order.length));
}

const HEX = /^#[0-9a-f]{6}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FOLDER_ID = /^(member|school):[a-z0-9_]{1,60}$/;
const LIST_ID = /^(member|school)(\/[a-z0-9_]{1,60})?$/;
const FOLDER_KEY = /^[a-z0-9_]{1,60}$/;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
export const isHex = (value: unknown): value is string => typeof value === "string" && HEX.test(value);
const pick = <T extends string>(value: unknown, options: readonly T[], fallback: T): T => (options.includes(value as T) ? value as T : fallback);
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  (typeof value === "number" && Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : fallback);

/** Any stored or submitted value as a valid Appearance: unknown keys are dropped, bad values fall back to the default. */
export function normalizeAppearance(input: unknown): Appearance {
  const value = isRecord(input) ? input : {};
  const base = DEFAULT_APPEARANCE;
  const background = isRecord(value.background) ? value.background : {};
  const icons = new Set<string>(FOLDER_ICONS.map(icon => icon.key));
  const entries = (source: unknown, limit: number) => (isRecord(source) ? Object.entries(source).slice(0, limit) : []);

  const folders: Record<string, FolderLook> = {};
  for (const [id, look] of entries(value.folders, 400)) {
    if (!FOLDER_ID.test(id) || !isRecord(look)) continue;
    const clean: FolderLook = { ...(isHex(look.color) ? { color: look.color } : {}), ...(icons.has(String(look.icon)) ? { icon: String(look.icon) } : {}) };
    if (Object.keys(clean).length) folders[id] = clean;
  }
  const schools: Record<string, SchoolLook> = {};
  for (const [id, look] of entries(value.schools, 200)) {
    if (!UUID.test(id) || !isRecord(look)) continue;
    const clean: SchoolLook = {
      ...(isHex(look.color) ? { color: look.color } : {}), ...(typeof look.imageId === "string" && UUID.test(look.imageId) ? { imageId: look.imageId } : {}),
    };
    if (Object.keys(clean).length) schools[id] = clean;
  }
  const order: Record<string, string[]> = {};
  for (const [id, keys] of entries(value.order, 100)) {
    if (!LIST_ID.test(id) || !Array.isArray(keys)) continue;
    const clean = [...new Set(keys.filter((key): key is string => typeof key === "string" && FOLDER_KEY.test(key)))].slice(0, 200);
    if (clean.length) order[id] = clean;
  }
  const preset = BACKGROUNDS.some(item => item.key === background.preset) ? String(background.preset) : null;
  const imageId = typeof background.imageId === "string" && UUID.test(background.imageId) ? background.imageId : null;
  const kind = pick(background.kind, ["none", "preset", "image"] as const, "none");
  return {
    theme: typeof value.theme === "string" && /^[a-z0-9-]{1,40}$/.test(value.theme) ? value.theme : base.theme,
    primary: isHex(value.primary) ? value.primary : null,
    accent: isHex(value.accent) ? value.accent : null,
    background: {
      kind: (kind === "preset" && !preset) || (kind === "image" && !imageId) ? "none" : kind, preset, imageId,
      opacity: clamp(background.opacity, 0, 100, base.background.opacity), brightness: clamp(background.brightness, 50, 150, base.background.brightness),
    },
    mode: pick(value.mode, ["light", "dark", "system"] as const, base.mode),
    font: pick(value.font, ["s", "m", "l", "xl"] as const, base.font),
    folderView: pick(value.folderView, ["grid", "list"] as const, base.folderView),
    cardSize: pick(value.cardSize, ["s", "m", "l"] as const, base.cardSize),
    folders, schools, order,
    pins: Array.isArray(value.pins) ? [...new Set(value.pins.filter((id): id is string => typeof id === "string" && FOLDER_ID.test(id)))].slice(0, 60) : [],
    greeting: value.greeting !== false,
    quotes: value.quotes !== false,
  };
}

/** البطاقة التعريفية المهنية. Everything on it is optional. */
export type ProfessionalCard = {
  vision: string; mission: string; values: string; quote: string;
  /** توقيع مهني: decorative text, not an approved digital signature. */
  signature: string;
  avatarIcon: string | null; photoId: string | null; coverId: string | null;
  updatedAt: string | null;
};
export const EMPTY_CARD: ProfessionalCard = { vision: "", mission: "", values: "", quote: "", signature: "", avatarIcon: null, photoId: null, coverId: null, updatedAt: null };
export const CARD_LIMITS = { vision: 600, mission: 600, values: 600, quote: 240, signature: 80 } as const;

// ───────────── dates (Asia/Riyadh, as YYYY-MM-DD) ─────────────
const DAY = 86_400_000;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
export const isDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(utc(value)) && new Date(utc(value)).toISOString().slice(0, 10) === value;
export const addDays = (date: string, days: number) => new Date(utc(date) + days * DAY).toISOString().slice(0, 10);
/** 0 = Sunday … 6 = Saturday. */
export const weekdayOf = (date: string) => new Date(utc(date)).getUTCDay();
const within = (date: string, start: string, end: string) => date >= start && date <= end;

const umalqura = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
const hijriCache = new Map<string, { year: number; month: number; day: number }>();
/** A date in the Umm al-Qura calendar. */
export function hijriOf(date: string) {
  let found = hijriCache.get(date);
  if (!found) {
    const parts = umalqura.formatToParts(utc(date) + DAY / 2);
    const part = (type: string) => Number(parts.find(item => item.type === type)?.value);
    found = { year: part("year"), month: part("month"), day: part("day") };
    if (hijriCache.size > 3000) hijriCache.clear();
    hijriCache.set(date, found);
  }
  return found;
}
export const HIJRI_MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"] as const;
export const GREGORIAN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
export const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] as const;

// ───────────── التقويم الدراسي ─────────────
export type DateRange = { label: string; start: string; end: string };
/** Dates of a school year that are not a term or a holiday. */
export const CALENDAR_EVENTS = [
  { key: "supervisorsReturn", label: "عودة المشرفات التربويات" }, { key: "staffReturn", label: "عودة الهيئة التعليمية والإدارية" },
  { key: "finals", label: "الاختبارات النهائية" }, { key: "nafes", label: "الاختبارات الوطنية «نافس»" },
  { key: "results", label: "إعلان النتائج" }, { key: "summer", label: "الإجازة الصيفية" },
] as const;
export type CalendarEventKey = (typeof CALENDAR_EVENTS)[number]["key"];
export type AcademicYear = {
  id: string;
  /** «1448-1449» and «2026-2027». */
  hijri: string; gregorian: string;
  terms: DateRange[]; holidays: DateRange[]; events: { kind: CalendarEventKey; start: string; end: string }[];
};

/**
 * العام الدراسي 1448-1449 for the general regions (Riyadh), as published by the Ministry of Education. It sets no dates for
 * the final exams, نافس or the results, so they are left for the admin to add.
 */
export const DEFAULT_ACADEMIC_YEAR: Omit<AcademicYear, "id"> = {
  hijri: "1448-1449", gregorian: "2026-2027",
  terms: [
    { label: "الفصل الدراسي الأول", start: "2026-08-23", end: "2027-01-07" },
    { label: "الفصل الدراسي الثاني", start: "2027-01-17", end: "2027-06-24" },
  ],
  holidays: [
    { label: "إجازة اليوم الوطني", start: "2026-09-23", end: "2026-09-26" },
    { label: "إجازة الخريف", start: "2026-11-20", end: "2026-11-28" },
    { label: "إجازة منتصف العام الدراسي", start: "2027-01-08", end: "2027-01-16" },
    { label: "إجازة يوم التأسيس", start: "2027-02-19", end: "2027-02-22" },
    { label: "إجازة عيد الفطر", start: "2027-02-26", end: "2027-03-13" },
    { label: "إجازة عيد الأضحى", start: "2027-05-07", end: "2027-05-22" },
  ],
  events: [
    { kind: "supervisorsReturn", start: "2026-08-11", end: "2026-08-13" },
    { kind: "staffReturn", start: "2026-08-16", end: "2026-08-20" },
    { kind: "summer", start: "2027-06-25", end: "2027-08-10" },
  ],
};

const yearDates = (year: Pick<AcademicYear, "terms" | "holidays" | "events">) => [...year.terms, ...year.holidays, ...year.events];
export const academicYearOn = <T extends Omit<AcademicYear, "id">>(years: readonly T[], date: string): T | null =>
  years.find(year => {
    const ranges = yearDates(year);
    return ranges.length > 0 && within(date, ranges.map(item => item.start).sort()[0], ranges.map(item => item.end).sort().at(-1)!);
  }) ?? null;

/** A school week runs Sunday–Thursday; a week that is entirely a holiday is not counted. Null outside the term or in such a week. */
export function schoolWeek(term: DateRange, holidays: readonly DateRange[], date: string) {
  if (!within(date, term.start, term.end)) return null;
  const off = (day: string) => holidays.some(item => within(day, item.start, item.end));
  const sundayOf = (day: string) => addDays(day, -weekdayOf(day));
  const counted = (sunday: string) => [0, 1, 2, 3, 4].some(index => !off(addDays(sunday, index)));
  const current = sundayOf(date);
  if (!counted(current)) return null;
  let week = 0;
  for (let sunday = sundayOf(term.start); sunday <= current; sunday = addDays(sunday, 7)) if (counted(sunday)) week += 1;
  return week;
}

/** What the calendar says about a day: the school year, its term and week, and the holiday if it is one. */
export function schoolDay(years: readonly Omit<AcademicYear, "id">[], date: string) {
  const year = academicYearOn(years, date);
  if (!year) return { hijri: "", gregorian: "", term: "", week: null as number | null, holiday: "" };
  const term = year.terms.find(item => within(date, item.start, item.end));
  const summer = year.events.some(item => item.kind === "summer" && within(date, item.start, item.end));
  const holiday = year.holidays.find(item => within(date, item.start, item.end))?.label ?? (summer ? "الإجازة الصيفية" : "");
  return { hijri: year.hijri, gregorian: year.gregorian, term: term?.label ?? "", week: term ? schoolWeek(term, year.holidays, date) : null, holiday };
}

// ───────────── 3. الموسمية ─────────────
export const OCCASION_CATEGORIES = [
  { key: "national", label: "وطنية" }, { key: "religious", label: "دينية" }, { key: "academic", label: "التقويم الدراسي" },
  { key: "professional", label: "تعليمية ومهنية وعالمية" },
] as const;
export type OccasionCategory = (typeof OCCASION_CATEGORIES)[number]["key"];

export const ACADEMIC_MOMENTS = [
  { key: "supervisorsReturn", label: "عودة المشرفات التربويات" }, { key: "staffReturn", label: "عودة الهيئة التعليمية والإدارية" },
  { key: "yearStart", label: "بداية العام الدراسي" }, { key: "termStart", label: "بداية فصل دراسي" }, { key: "return", label: "العودة بعد إجازة" },
  { key: "finals", label: "الاختبارات النهائية" }, { key: "nafes", label: "اختبارات «نافس»" }, { key: "results", label: "إعلان النتائج" },
  { key: "termEnd", label: "نهاية الفصل الدراسي" }, { key: "yearEnd", label: "نهاية العام الدراسي" }, { key: "holiday", label: "إجازة رسمية" },
  { key: "summer", label: "الإجازة الصيفية" },
] as const;
export type AcademicMoment = (typeof ACADEMIC_MOMENTS)[number]["key"];

export type MonthDay = { month: number; day: number };
/**
 * When an occasion shows. Yearly dates: from `start` to `end` (both included; may cross the year's end) in either calendar,
 * every year (`year` null) or once, in the year it starts · the nth weekday of a Gregorian month · a moment of the school
 * calendar (for `days` days, where the calendar gives a day and not a period).
 */
export type OccasionSchedule =
  | { type: "hijri" | "gregorian"; start: MonthDay; end: MonthDay; year: number | null }
  | { type: "weekday"; month: number; nth: number; weekday: number; days: number }
  | { type: "academic"; moment: AcademicMoment; days: number };

export const ORNAMENTS = ["none", "sadu", "najdi", "qatt", "arches", "palms", "dunes", "stars", "crescent", "lanterns", "books", "dots", "hexagons", "waves", "shapes", "lines"] as const;
export type Ornament = (typeof ORNAMENTS)[number];
export const ORNAMENT_LABELS: Record<Ornament, string> = {
  none: "بلا زخرفة", sadu: "سدو", najdi: "مثلثات نجدية", qatt: "قط عسيري", arches: "أقواس", palms: "نخيل", dunes: "كثبان", stars: "نجوم ثمانية",
  crescent: "هلال", lanterns: "فوانيس", books: "كتب", dots: "نقاط", hexagons: "سداسيات", waves: "أمواج", shapes: "أشكال حرة", lines: "خطوط",
};

/** `auto`: by its dates · `on`: shown now until changed · `off`: kept in the register, never shown. */
export type OccasionMode = "auto" | "on" | "off";
export type Occasion = {
  id: string; name: string; category: OccasionCategory; schedule: OccasionSchedule;
  /** Days the dates move by when the official announcement differs from the calendar (−3…3). */
  shiftDays: number;
  mode: OccasionMode;
  /** 1–100: the higher one shows when several fall on a day. */
  priority: number;
  phrase: string; primary: string; secondary: string; ornament: Ornament; coverId: string | null; logoId: string | null;
  updatedAt: string;
};

const md = (month: number, day: number): MonthDay => ({ month, day });
const yearly = (type: "hijri" | "gregorian", start: MonthDay, end: MonthDay = start): OccasionSchedule => ({ type, start, end, year: null });
const moment = (key: AcademicMoment, days = 1): OccasionSchedule => ({ type: "academic", moment: key, days });
type Seed = Omit<Occasion, "id" | "updatedAt" | "coverId" | "logoId" | "shiftDays"> & { key: string };
const seed = (
  key: string, category: OccasionCategory, name: string, schedule: OccasionSchedule, priority: number, phrase: string,
  [primary, secondary]: [string, string], ornament: Ornament, mode: OccasionMode = "auto",
): Seed => ({ key, category, name, schedule, priority, phrase, primary, secondary, ornament, mode });

const GREEN: [string, string] = ["#0b5a3c", "#c9a75a"];
const NIGHT: [string, string] = ["#23305e", "#d8b866"];
const SCHOOL: [string, string] = ["#0f6068", "#8fd0c8"];
const WARM: [string, string] = ["#7a4a2b", "#e0bd85"];
const SKY: [string, string] = ["#245a8d", "#9cc7ea"];

/**
 * The register every scope starts with. The world days (category "professional") start off: their names, dates and approval
 * must be checked with the competent authorities before the admin turns them on.
 */
export const DEFAULT_OCCASIONS: readonly Seed[] = [
  seed("founding-day", "national", "يوم التأسيس السعودي", yearly("gregorian", md(2, 22)), 92, "جذور راسخة، وتاريخ عريق، ومستقبل واعد.", ["#5a3a22", "#d9b779"], "najdi"),
  seed("flag-day", "national", "يوم العلم السعودي", yearly("gregorian", md(3, 11)), 92, "راية عز، ورمز سيادة، وهوية وطن.", GREEN, "palms"),
  seed("national-day", "national", "اليوم الوطني السعودي", yearly("gregorian", md(9, 23)), 95, "وطن نعتز به، وعطاء نواصل به مسيرة البناء.", GREEN, "sadu"),

  seed("hijri-year", "religious", "بداية العام الهجري", yearly("hijri", md(1, 1)), 70, "عام هجري جديد، جعله الله عام خير وبركة.", NIGHT, "stars"),
  seed("ramadan", "religious", "شهر رمضان المبارك", yearly("hijri", md(9, 1), md(9, 20)), 60, "شهر مبارك، تقبّل الله منا ومنكم صالح الأعمال.", NIGHT, "lanterns"),
  seed("last-ten", "religious", "العشر الأواخر من رمضان", yearly("hijri", md(9, 21), md(9, 30)), 75, "بلّغنا الله وإياكم ليلة القدر، وتقبّل منا ومنكم.", ["#1d2747", "#d8b866"], "crescent"),
  seed("eid-fitr", "religious", "عيد الفطر المبارك", yearly("hijri", md(10, 1), md(10, 4)), 94, "تقبّل الله طاعاتكم، وكل عام وأنتم بخير.", ["#0e6b62", "#e3c27a"], "stars"),
  seed("dhul-hijjah", "religious", "عشر ذي الحجة", yearly("hijri", md(12, 1), md(12, 8)), 72, "أيام مباركة، نسأل الله لنا ولكم القبول.", WARM, "arches"),
  seed("hajj", "religious", "موسم الحج", yearly("hijri", md(12, 8), md(12, 13)), 78, "حجًا مبرورًا، وسعيًا مشكورًا، وذنبًا مغفورًا.", WARM, "arches"),
  seed("arafah", "religious", "يوم عرفة", yearly("hijri", md(12, 9)), 93, "خير يوم طلعت عليه الشمس، تقبّل الله دعاءكم.", ["#6b4a2f", "#ecd3a4"], "dunes"),
  seed("eid-adha", "religious", "عيد الأضحى المبارك", yearly("hijri", md(12, 10), md(12, 13)), 94, "أضحى مبارك، أعاده الله علينا بالخير والبركات.", ["#0e6b62", "#e3c27a"], "stars"),

  seed("supervisors-return", "academic", "عودة المشرفات التربويات", moment("supervisorsReturn", 3), 55, "أهلًا بعودتكن، عام جديد من العطاء والإشراف المتميز.", SCHOOL, "dots"),
  seed("staff-return", "academic", "عودة الهيئة التعليمية والإدارية", moment("staffReturn", 5), 55, "أهلًا بمن يصنعون الأثر، عودة موفقة للجميع.", SCHOOL, "books"),
  seed("year-start", "academic", "بداية العام الدراسي", moment("yearStart", 7), 58, "عام جديد، وطموح يتجدد، وعطاء يستمر.", SCHOOL, "books"),
  seed("term-start", "academic", "بداية الفصل الدراسي", moment("termStart", 5), 56, "فصل جديد، وخطوة أخرى نحو أهدافنا.", SCHOOL, "books"),
  seed("return", "academic", "العودة بعد الإجازة", moment("return", 3), 50, "عودًا حميدًا، ونواصل معًا مسيرة الإنجاز.", SCHOOL, "waves"),
  seed("finals", "academic", "الاختبارات النهائية", moment("finals"), 52, "جهود تُثمر، وطموحات تتحقق.", SKY, "lines"),
  seed("nafes", "academic", "الاختبارات الوطنية «نافس»", moment("nafes"), 54, "نافس بثقة، فالتميز ثمرة العمل المستمر.", SKY, "hexagons"),
  seed("results", "academic", "إعلان النتائج", moment("results", 2), 53, "مبارك لأبنائنا وبناتنا ثمرة اجتهادهم.", SKY, "stars"),
  seed("term-end", "academic", "نهاية الفصل الدراسي", moment("termEnd", 3), 48, "ختام فصل حافل بالعطاء، شكرًا لجهودكن.", SCHOOL, "waves"),
  seed("year-end", "academic", "نهاية العام الدراسي", moment("yearEnd", 7), 57, "عام من العطاء والإنجاز، شكرًا لكل جهد صنع الفرق.", ["#0f6068", "#d8b866"], "stars"),
  seed("holiday", "academic", "إجازة رسمية", moment("holiday"), 40, "إجازة سعيدة، نتمنى لكن وقتًا طيبًا.", SKY, "dunes"),
  seed("summer", "academic", "الإجازة الصيفية", moment("summer"), 30, "إجازة صيفية سعيدة، وإلى لقاء متجدد.", ["#1f6f8b", "#f0cf8e"], "waves"),

  seed("world-education", "professional", "اليوم العالمي للتعليم", yearly("gregorian", md(1, 24)), 62, "بالتعليم نبني الإنسان ونصنع المستقبل.", SCHOOL, "books", "off"),
  seed("world-women", "professional", "اليوم العالمي للمرأة", yearly("gregorian", md(3, 8)), 62, "شريكة في البناء، وصانعة للأثر.", ["#6a4b8a", "#d7c2ea"], "shapes", "off"),
  seed("social-responsibility", "professional", "يوم المسؤولية الاجتماعية السعودي", yearly("gregorian", md(3, 23)), 62, "مسؤوليتنا المجتمعية عطاء يمتد أثره.", ["#04785a", "#9fd9c0"], "dots", "off"),
  seed("world-health", "professional", "اليوم العالمي للصحة", yearly("gregorian", md(4, 7)), 62, "صحة أفضل، لحياة وتعليم أفضل.", ["#1d7a80", "#a8dfe0"], "waves", "off"),
  seed("creativity", "professional", "اليوم العالمي للإبداع والابتكار", yearly("gregorian", md(4, 21)), 62, "فكرة مبدعة اليوم، إنجاز كبير غدًا.", ["#8a5a14", "#f2cf87"], "shapes", "off"),
  seed("world-book", "professional", "اليوم العالمي للكتاب وحقوق المؤلف", yearly("gregorian", md(4, 23)), 62, "في كل كتاب نافذة على عالم أوسع.", WARM, "books", "off"),
  seed("environment", "professional", "اليوم العالمي للبيئة", yearly("gregorian", md(6, 5)), 62, "بيئتنا أمانة، ووعينا يصونها.", ["#3f6b2b", "#bcd99a"], "palms", "off"),
  seed("literacy", "professional", "اليوم العالمي لمحو الأمية", yearly("gregorian", md(9, 8)), 62, "الحرف الأول بداية كل طريق.", SKY, "books", "off"),
  seed("world-teacher", "professional", "اليوم العالمي للمعلم", yearly("gregorian", md(10, 5)), 64, "شكرًا لكل من يصنع بالعلم مستقبلًا.", SCHOOL, "stars", "off"),
  seed("mental-health", "professional", "اليوم العالمي للصحة النفسية", yearly("gregorian", md(10, 10)), 62, "راحة النفس أساس العطاء.", ["#4a6a8a", "#c4d8ea"], "waves", "off"),
  seed("principals", "professional", "يوم تقدير المديرين", yearly("gregorian", md(10, 16)), 62, "قيادة ملهمة تصنع مدرسة متميزة.", ["#414a52", "#d0b47a"], "lines", "off"),
  seed("quality", "professional", "اليوم العالمي للجودة", { type: "weekday", month: 11, nth: 2, weekday: 4, days: 1 }, 62, "الجودة ثقافة، والإتقان مسؤولية.", ["#2450b2", "#a9c0f2"], "hexagons", "off"),
  seed("world-child", "professional", "اليوم العالمي للطفل", yearly("gregorian", md(11, 20)), 62, "طفولة آمنة، ومستقبل مشرق.", ["#1f7fa8", "#f6d27d"], "shapes", "off"),
  seed("disability", "professional", "اليوم العالمي للأشخاص ذوي الإعاقة", yearly("gregorian", md(12, 3)), 62, "بالتمكين والشمول نصنع الفرق.", ["#6a54a3", "#cfc3ec"], "dots", "off"),
  seed("volunteer", "professional", "اليوم العالمي للتطوع", yearly("gregorian", md(12, 5)), 62, "عطاء بلا حدود، وأثر لا يُنسى.", ["#a04a3a", "#f0c0a8"], "shapes", "off"),
  seed("anti-corruption", "professional", "اليوم الدولي لمكافحة الفساد", yearly("gregorian", md(12, 9)), 62, "النزاهة مسؤولية الجميع.", ["#1f3157", "#a9b8d6"], "lines", "off"),
  seed("arabic", "professional", "اليوم العالمي للغة العربية", yearly("gregorian", md(12, 18)), 64, "لغتنا هويتنا، وبها نفخر ونرتقي.", ["#04604e", "#d8b866"], "stars", "off"),
];

/** The dates of a school-calendar moment, each with what the calendar calls it. */
function momentRanges(years: readonly Omit<AcademicYear, "id">[], key: AcademicMoment, days: number): DateRange[] {
  const span = (start: string): { start: string; end: string } => ({ start, end: addDays(start, Math.max(1, days) - 1) });
  const until = (end: string) => ({ start: addDays(end, 1 - Math.max(1, days)), end });
  return years.flatMap(({ terms, holidays, events }): DateRange[] => {
    switch (key) {
      case "yearStart": return terms.slice(0, 1).map(term => ({ label: "", ...span(term.start) }));
      case "termStart": return terms.slice(1).map(term => ({ label: `بداية ${term.label}`, ...span(term.start) }));
      case "termEnd": return terms.slice(0, -1).map(term => ({ label: `نهاية ${term.label}`, ...until(term.end) }));
      case "yearEnd": return terms.slice(-1).map(term => ({ label: "", ...until(term.end) }));
      case "holiday": return holidays;
      case "return": return holidays.flatMap(holiday => {
        let day = addDays(holiday.end, 1);
        while (weekdayOf(day) > 4) day = addDays(day, 1); // the first Sunday–Thursday after it
        return terms.some(term => term.start === day) ? [] : [{ label: `العودة بعد ${holiday.label}`, ...span(day) }];
      });
      // The calendar gives these a period; a single day still shows for `days`.
      default: return events.filter(event => event.kind === key).map(event => {
        const end = span(event.start).end;
        return { label: "", start: event.start, end: event.end > end ? event.end : end };
      });
    }
  });
}

/** Whether a schedule covers a day: null, or the calendar's own name for it ("" when it has none). */
function scheduleOn(schedule: OccasionSchedule, date: string, years: readonly Omit<AcademicYear, "id">[]): string | null {
  if (schedule.type === "academic") return momentRanges(years, schedule.moment, schedule.days).find(range => within(date, range.start, range.end))?.label ?? null;
  const [year, month, day] = date.split("-").map(Number);
  if (schedule.type === "weekday") {
    const first = `${year}-${String(schedule.month).padStart(2, "0")}-01`;
    const start = addDays(first, ((schedule.weekday - weekdayOf(first) + 7) % 7) + (schedule.nth - 1) * 7);
    return within(date, start, addDays(start, Math.max(1, schedule.days) - 1)) ? "" : null;
  }
  const on = schedule.type === "hijri" ? hijriOf(date) : { year, month, day };
  const value = on.month * 100 + on.day;
  const start = schedule.start.month * 100 + schedule.start.day;
  const end = schedule.end.month * 100 + schedule.end.day;
  const wraps = end < start;
  if (wraps ? value < start && value > end : value < start || value > end) return null;
  const startedIn = wraps && value <= end ? on.year - 1 : on.year;
  return schedule.year === null || schedule.year === startedIn ? "" : null;
}

/** The occasion to show on a day (or null for the basic identity), and the calendar's name for it when it has one. */
export function occasionOn<T extends Pick<Occasion, "schedule" | "shiftDays" | "mode" | "priority">>(
  occasions: readonly T[], date: string, years: readonly Omit<AcademicYear, "id">[],
): { occasion: T; label: string } | null {
  let best: { occasion: T; label: string; rank: number } | null = null;
  for (const occasion of occasions) {
    if (occasion.mode === "off") continue;
    const label = occasion.mode === "on" ? "" : scheduleOn(occasion.schedule, addDays(date, -occasion.shiftDays), years);
    if (label === null) continue;
    const rank = occasion.priority + (occasion.mode === "on" ? 1000 : 0);
    if (!best || rank > best.rank) best = { occasion, label, rank };
  }
  return best && { occasion: best.occasion, label: best.label };
}

/** The next time an occasion's dates come round, from `from` on (within about 13 months). */
export function nextDates(occasion: Pick<Occasion, "schedule" | "shiftDays">, from: string, years: readonly Omit<AcademicYear, "id">[]): { start: string; end: string } | null {
  const on = (date: string) => scheduleOn(occasion.schedule, addDays(date, -occasion.shiftDays), years) !== null;
  for (let index = 0; index < 400; index += 1) {
    const start = addDays(from, index);
    if (!on(start)) continue;
    let end = start;
    while (on(addDays(end, 1)) && end < addDays(start, 120)) end = addDays(end, 1);
    return { start, end };
  }
  return null;
}

const integer = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
/** A submitted schedule, or an Arabic reason why it is refused. */
export function readSchedule(value: unknown): OccasionSchedule | string {
  if (!isRecord(value)) return "اختاري موعد المناسبة";
  if (value.type === "academic") {
    const key = ACADEMIC_MOMENTS.find(item => item.key === value.moment)?.key;
    return key && integer(value.days, 1, 60) ? { type: "academic", moment: key, days: value.days } : "اختاري موعداً من التقويم الدراسي، والمدة من يوم إلى ٦٠ يوماً";
  }
  if (value.type === "weekday") {
    return integer(value.month, 1, 12) && integer(value.nth, 1, 4) && integer(value.weekday, 0, 6) && integer(value.days, 1, 60)
      ? { type: "weekday", month: value.month, nth: value.nth, weekday: value.weekday, days: value.days } : "الموعد الشهري غير صحيح";
  }
  if (value.type !== "hijri" && value.type !== "gregorian") return "اختاري التقويم الهجري أو الميلادي";
  const lengths = value.type === "hijri" ? Array<number>(12).fill(30) : [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const read = (point: unknown): MonthDay | null =>
    isRecord(point) && integer(point.month, 1, 12) && integer(point.day, 1, lengths[point.month - 1]) ? { month: point.month, day: point.day } : null;
  const start = read(value.start);
  const end = read(value.end);
  if (!start || !end) return "تاريخ البداية أو النهاية غير صحيح";
  const year = value.year ?? null;
  if (year !== null && !(value.type === "hijri" ? integer(year, 1400, 1600) : integer(year, 2020, 2200))) return "السنة غير صحيحة";
  return { type: value.type, start, end, year: year as number | null };
}

// ───────────── العبارات ─────────────
export type Phrases = { morning: string[]; evening: string[]; quotes: string[] };
export const DEFAULT_PHRASES: Phrases = {
  morning: ["صباح الخير", "صباح الإنجاز", "صباح العطاء", "صباح التميز"],
  evening: ["مساء الخير", "مساء الإنجاز"],
  quotes: [
    "الأثر الجميل يبدأ بخطوة صادقة.", "التخطيط الجيد نصف الإنجاز.", "نبني المدرسة حين نبني الإنسان.", "كل زيارة فرصة لدعم وتمكين.",
    "الإتقان عادة يصنعها الاستمرار.", "بالتعاون تتسع دائرة الأثر.", "القيادة إصغاء قبل أن تكون توجيهاً.", "من التفاصيل الصغيرة تُصنع الفروق الكبيرة.",
    "التطوير رحلة مستمرة لا محطة وصول.", "الكلمة الطيبة وقود العمل.", "وضوح الهدف يختصر الطريق.", "العمل بروح الفريق يضاعف النتائج.",
  ],
};
/** The day's line from a list: the same all day, another one tomorrow. */
export const ofTheDay = (items: readonly string[], date: string, offset = 0) => (items.length ? items[(Math.floor(utc(date) / DAY) + offset) % items.length] : "");

// ───────────── المكتبة الجاهزة ─────────────
/** What the admin changed in the ready-made library: hidden built-in items, colour themes she added, and uploaded backgrounds. */
export type Library = { hiddenThemes: string[]; hiddenBackgrounds: string[]; hiddenIcons: string[]; themes: ColorTheme[]; images: { id: string; label: string }[] };
export const EMPTY_LIBRARY: Library = { hiddenThemes: [], hiddenBackgrounds: [], hiddenIcons: [], themes: [], images: [] };
export function normalizeLibrary(input: unknown): Library {
  const value = isRecord(input) ? input : {};
  const keys = (list: unknown, known: readonly { key: string }[]) => (Array.isArray(list) ? known.filter(item => list.includes(item.key)).map(item => item.key) : []);
  const list = (source: unknown) => (Array.isArray(source) ? source.filter(isRecord) : []);
  const label = (text: unknown) => (typeof text === "string" ? text.trim().slice(0, 60) : "");
  return {
    hiddenThemes: keys(value.hiddenThemes, COLOR_THEMES), hiddenBackgrounds: keys(value.hiddenBackgrounds, BACKGROUNDS),
    hiddenIcons: keys(value.hiddenIcons, FOLDER_ICONS.filter(icon => icon.key !== "folder")),
    themes: list(value.themes).filter(item => typeof item.key === "string" && /^x-[a-z0-9]{4,20}$/.test(item.key) && isHex(item.primary) && isHex(item.accent) && label(item.label))
      .slice(0, 30).map(item => ({ key: String(item.key), label: label(item.label), primary: String(item.primary), accent: String(item.accent) })),
    images: list(value.images).filter(item => typeof item.id === "string" && UUID.test(item.id)).slice(0, 40).map(item => ({ id: String(item.id), label: label(item.label) || "خلفية" })),
  };
}

// ───────────── الرسائل العامة ─────────────
export const ANNOUNCEMENT_KINDS = [
  { key: "welcome", label: "ترحيب" }, { key: "national", label: "تهنئة وطنية" }, { key: "eid", label: "تهنئة بالعيد" }, { key: "thanks", label: "شكر للفريق" },
  { key: "motivation", label: "عبارة مهنية" }, { key: "guidance", label: "توجيه عام" }, { key: "yearStart", label: "بداية العام الدراسي" },
  { key: "yearEnd", label: "نهاية العام الدراسي" }, { key: "exams", label: "فترة الاختبارات" }, { key: "return", label: "العودة بعد الإجازة" },
] as const;
export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number]["key"];
/** To the whole team, never to one member. Shown from startsOn to endsOn (both included), then hidden by itself. */
export type Announcement = { id: string; kind: AnnouncementKind; body: string; startsOn: string; endsOn: string; authorName: string; authorTitle: string; updatedAt: string };

// ───────────── what the app opens with (GET /identity) ─────────────
export type Identity = {
  today: string;
  institution: Institution;
  statement: Statement;
  years: AcademicYear[];
  /** Today's occasion, or null for the basic identity. */
  occasion: (Occasion & { label: string }) | null;
  announcements: Announcement[];
  phrases: Phrases;
  library: Library;
  appearance: Appearance;
  card: ProfessionalCard;
  /** مسؤول النظام: may open إدارة الهوية. */
  admin: boolean;
};

/** One member as the leadership page shows her: every card has the same parts; facts only, no scores. */
export type TeamCard = {
  id: string; name: string; title: string; clusterLabel: string; avatarIcon: string | null; photoId: string | null;
  vision: string; mission: string; values: string; quote: string;
  lastActivityAt: string | null; folderCount: number; documentCount: number; schoolCount: number;
};
/** An account of رئيسة النطاق or her deputy, and whether it also manages the platform's identity. */
export type AdminAccount = { id: string; name: string; email: string; title: string; admin: boolean };
