"use client";

import { ofTheDay, schoolDay, type Occasion } from "@rasd/schemas";
import { CalendarDays } from "lucide-react";
import { CSSProperties, ReactNode, useMemo } from "react";
import { ar } from "../../lib/format";
import { ornament } from "../../lib/identity/art";
import { gregorianText, greetingOf, hijriText, schoolYearText, weekdayName } from "../../lib/identity/dates";
import { usePicture } from "../../lib/identity/images";
import { darken, fillOf } from "../../lib/identity/theme";
import { useIdentity } from "./provider";

type Look = Pick<Occasion, "name" | "phrase" | "primary" | "secondary" | "ornament" | "coverId" | "logoId"> & { label?: string };

/** The banner's surface for an occasion: its cover, or its colours with its ornament. White text always reads on it. */
function surfaceOf(occasion: Look | null, cover: string | null): CSSProperties | undefined {
  if (!occasion) return undefined;
  const base = fillOf(occasion.primary);
  const colors = { "--occasion": base, "--occasion-2": occasion.secondary } as CSSProperties;
  if (cover) return { ...colors, backgroundColor: base, backgroundImage: `linear-gradient(90deg, ${darken(base, 0.45)}8c, ${darken(base, 0.45)}d9), url("${cover}")`, backgroundSize: "cover", backgroundPosition: "center" };
  return { ...colors, backgroundImage: `linear-gradient(135deg, ${darken(base, 0.35)}, ${base})` };
}

/** What an occasion adds to the banner. Also the admin's preview, before she publishes it. */
export function OccasionBanner({ occasion, children }: { occasion: Look | null; children?: ReactNode }) {
  const cover = usePicture(occasion?.coverId);
  const logo = usePicture(occasion?.logoId);
  return (
    <section className={`hero${occasion ? " is-occasion" : ""}`} style={surfaceOf(occasion, cover)} aria-label={occasion ? occasion.label || occasion.name : "اليوم"}>
      {(!occasion || !cover) && <span className="hero-art" style={ornament(occasion?.ornament ?? "dots", occasion ? `${occasion.secondary}47` : "#ffffff1c")} aria-hidden />}
      <div className="hero-body">
        {children}
        {occasion && (
          <div className="hero-occasion">
            {logo && <img src={logo} alt={`شعار ${occasion.name}`} />}
            <div><b>{occasion.label || occasion.name}</b>{occasion.phrase && <p>{occasion.phrase}</p>}</div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Today: greeting, both dates, the school calendar, and the season's occasion when there is one. */
export function Hero({ name }: { name: string }) {
  const { identity, appearance } = useIdentity();
  const { today, years, occasion, phrases } = identity;
  // By the time she opened the page (these pages are drawn in the browser only, after her data arrives).
  const greeting = useMemo(() => (appearance.greeting ? greetingOf(phrases, today) : ""), [appearance.greeting, phrases, today]);
  const day = schoolDay(years, today);
  const facts = [
    day.hijri && `العام الدراسي ${schoolYearText(day.hijri, day.gregorian)}`, day.term, day.week !== null && `الأسبوع ${ar(day.week)}`,
  ].filter((item): item is string => Boolean(item));
  const quote = appearance.quotes && !occasion ? ofTheDay(phrases.quotes, today) : "";

  return (
    <OccasionBanner occasion={occasion}>
      <p className="hero-date">
        <CalendarDays aria-hidden />
        <span>{weekdayName(today)}</span><span>{hijriText(today)}</span><span><bdi dir="ltr" lang="en">{gregorianText(today)}</bdi></span>
      </p>
      <h1>{greeting ? `${greeting}، ${name}` : `أهلاً ${name}`}</h1>
      {(facts.length > 0 || day.holiday) && (
        <ul className="hero-facts">
          {facts.map(fact => <li key={fact}>{fact}</li>)}
          {day.holiday && <li className="is-holiday">{day.holiday}</li>}
        </ul>
      )}
      {quote && <p className="hero-quote">{quote}</p>}
    </OccasionBanner>
  );
}
