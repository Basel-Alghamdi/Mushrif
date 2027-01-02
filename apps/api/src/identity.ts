// الهوية البصرية as data: the scope's letterhead and registers, each user's look and card (see @rasd/schemas identity.ts).
// jsonb is read as text: postgres.camel would rewrite the keys inside it (a folder key like professional_development).
import {
  DEFAULT_ACADEMIC_YEAR, DEFAULT_APPEARANCE, DEFAULT_LETTERHEAD, DEFAULT_OCCASIONS, DEFAULT_PHRASES, EMPTY_CARD, normalizeAppearance, normalizeLibrary,
  type AcademicYear, type Announcement, type Appearance, type Institution, type Library, type Occasion, type Phrases, type ProfessionalCard, type Statement,
} from "@rasd/schemas";
import { atomically, type Row, type Sql } from "./db.js";

const json = <T>(value: unknown, fallback: T): T => { try { return value == null ? fallback : JSON.parse(String(value)) as T; } catch { return fallback; } };
const iso = (value: unknown) => (value instanceof Date ? value.toISOString() : String(value));
const text = (value: unknown) => (value == null ? "" : String(value));
const idOrNull = (value: unknown) => (value ? String(value) : null);

export type DistrictIdentity = { institution: Institution; statement: Statement; phrases: Phrases; library: Library };

const readIdentity = async (db: Sql, districtId: string) =>
  (await db`select *, phrases::text as phrases_json, library::text as library_json from district_identity where district_id = ${districtId}`)[0];

const identityOf = (row: Row): DistrictIdentity => ({
  institution: { lines: row.letterhead as string[], ministryLogoId: idOrNull(row.ministryLogoId), platformLogoId: idOrNull(row.platformLogoId) },
  statement: { vision: text(row.vision), mission: text(row.mission), values: text(row.coreValues) },
  phrases: { ...DEFAULT_PHRASES, ...json<Partial<Phrases>>(row.phrasesJson, {}) },
  library: normalizeLibrary(json(row.libraryJson, {})),
});

/**
 * The scope's identity. The first time it is opened, the letterhead, the school year and the register of occasions are
 * written once, together; afterwards they are the admin's, and nothing she removed comes back.
 */
export async function districtIdentity(db: Sql, districtId: string): Promise<DistrictIdentity> {
  const existing = await readIdentity(db, districtId);
  if (existing) return identityOf(existing);
  await atomically(db, async tx => {
    const [created] = await tx`
      insert into district_identity (district_id, letterhead, phrases)
      values (${districtId}, ${tx.array(DEFAULT_LETTERHEAD)}, ${JSON.stringify(DEFAULT_PHRASES)}::text::jsonb)
      on conflict (district_id) do nothing returning district_id`;
    if (!created) return; // another request got here first
    const year = DEFAULT_ACADEMIC_YEAR;
    await tx`
      insert into academic_years (district_id, hijri, gregorian, terms, holidays, events)
      values (${districtId}, ${year.hijri}, ${year.gregorian}, ${JSON.stringify(year.terms)}::text::jsonb, ${JSON.stringify(year.holidays)}::text::jsonb, ${JSON.stringify(year.events)}::text::jsonb)`;
    await tx`insert into occasions ${tx(DEFAULT_OCCASIONS.map((item, index) => ({
      districtId, seedKey: item.key, name: item.name, category: item.category, schedule: tx.json(item.schedule as never), mode: item.mode,
      priority: item.priority, phrase: item.phrase, primaryColor: item.primary, secondaryColor: item.secondary, ornament: item.ornament, sortOrder: index,
    })))} on conflict (district_id, seed_key) do nothing`;
  });
  return identityOf((await readIdentity(db, districtId))!);
}

export const occasionOf = (row: Row): Occasion => ({
  id: String(row.id), name: String(row.name), category: row.category, schedule: json(row.scheduleJson, {}) as Occasion["schedule"], shiftDays: Number(row.shiftDays),
  mode: row.mode, priority: Number(row.priority), phrase: text(row.phrase), primary: String(row.primaryColor), secondary: String(row.secondaryColor),
  ornament: row.ornament, coverId: idOrNull(row.coverId), logoId: idOrNull(row.logoId), updatedAt: iso(row.updatedAt),
});
/** The register in its order; `shown` leaves out what is switched off. */
export const loadOccasions = async (db: Sql, districtId: string, shown = false) => (await db`
  select *, schedule::text as schedule_json from occasions
  where district_id = ${districtId} and deleted_at is null ${shown ? db`and mode <> 'off'` : db``} order by sort_order, created_at`).map(occasionOf);

export const academicYearOf = (row: Row): AcademicYear => ({
  id: String(row.id), hijri: String(row.hijri), gregorian: String(row.gregorian),
  terms: json(row.termsJson, []), holidays: json(row.holidaysJson, []), events: json(row.eventsJson, []),
});
export const loadYears = async (db: Sql, districtId: string) => (await db`
  select id, hijri, gregorian, terms::text as terms_json, holidays::text as holidays_json, events::text as events_json from academic_years
  where district_id = ${districtId} and deleted_at is null order by gregorian desc, created_at desc`).map(academicYearOf);

/** Messages to the team: those showing on a day, or (for the head) all of them, newest first. */
export const loadAnnouncements = async (db: Sql, districtId: string, on: string | null): Promise<Announcement[]> => (await db`
  select a.id, a.kind, a.body, a.starts_on::text as starts_on, a.ends_on::text as ends_on, a.updated_at, p.name as author_name, p.title as author_title
  from announcements a left join profiles p on p.id = a.author_id
  where a.district_id = ${districtId} and a.deleted_at is null ${on ? db`and ${on}::date between a.starts_on and a.ends_on` : db``}
  order by a.starts_on desc, a.created_at desc limit ${on ? 10 : 100}`).map(row => ({
  id: String(row.id), kind: row.kind, body: String(row.body), startsOn: String(row.startsOn), endsOn: String(row.endsOn),
  authorName: text(row.authorName), authorTitle: text(row.authorTitle), updatedAt: iso(row.updatedAt),
}));

export const cardFrom = (row: Row | undefined): ProfessionalCard => (row ? {
  vision: text(row.vision), mission: text(row.mission), values: text(row.coreValues), quote: text(row.quote), signature: text(row.signature),
  avatarIcon: idOrNull(row.avatarIcon), photoId: idOrNull(row.photoId), coverId: idOrNull(row.coverId), updatedAt: iso(row.updatedAt),
} : EMPTY_CARD);
export const cardOf = async (db: Sql, userId: string) => cardFrom((await db`select * from professional_cards where user_id = ${userId}`)[0]);

export async function appearanceOf(db: Sql, userId: string): Promise<Appearance> {
  const [row] = await db`select settings::text as settings from user_appearance where user_id = ${userId}`;
  return row ? normalizeAppearance(json(row.settings, {})) : DEFAULT_APPEARANCE;
}
