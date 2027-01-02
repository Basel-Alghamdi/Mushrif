// Today as the home page writes it, always in Riyadh time.
import { GREGORIAN_MONTHS, HIJRI_MONTHS, WEEKDAYS, hijriOf, ofTheDay, riyadhDate, weekdayOf, type Phrases } from "@rasd/schemas";
import { ar } from "../format";

export const weekdayName = (date: string) => WEEKDAYS[weekdayOf(date)];
/** «٢٤ رجب ١٤٤٨هـ» */
export const hijriText = (date: string) => { const { day, month, year } = hijriOf(date); return `${ar(String(day))} ${HIJRI_MONTHS[month - 1]} ${ar(String(year))}هـ`; };
/** “2 January 2027”: the month's name in English. */
export const gregorianText = (date: string) => { const [year, month, day] = date.split("-").map(Number); return `${day} ${GREGORIAN_MONTHS[month - 1]} ${year}`; };
/** The Riyadh day an instant falls on. */
export const dayOf = (instant: string) => riyadhDate(new Date(instant));
/** «١٤٤٨-١٤٤٩هـ / 2026-2027م» */
export const schoolYearText = (hijri: string, gregorian: string) => `${ar(hijri)}هـ / ${ar(gregorian)}م`;

const riyadhHour = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
/** The greeting for the time she opened the page; another one each day. */
export function greetingOf(phrases: Phrases, date: string) {
  const morning = riyadhHour() >= 4 && riyadhHour() < 12;
  return ofTheDay(morning ? phrases.morning : phrases.evening, date) || (morning ? "صباح الخير" : "مساء الخير");
}
