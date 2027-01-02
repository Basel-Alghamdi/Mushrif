"use client";

import { ANNOUNCEMENT_KINDS, type Announcement } from "@rasd/schemas";
import { ChevronDown, Megaphone } from "lucide-react";
import { useState } from "react";
import { useIdentity } from "./provider";

export const kindLabel = (kind: Announcement["kind"]) => ANNOUNCEMENT_KINDS.find(item => item.key === kind)?.label ?? "";

/** The team's messages: read in place, nothing to close or confirm. The newest first; the others fold under it. */
export function Announcements() {
  const { announcements } = useIdentity().identity;
  const [all, setAll] = useState(false);
  if (!announcements.length) return null;
  const shown = all ? announcements : announcements.slice(0, 1);
  return (
    <section className="ann" aria-label="رسائل عامة للفريق">
      <span className="ann-icon" aria-hidden><Megaphone /></span>
      <div className="ann-list">
        {shown.map(item => (
          <article key={item.id}>
            <p className="ann-body">{item.body}</p>
            <small>{[kindLabel(item.kind), [item.authorTitle || "رئيسة النطاق", item.authorName].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}</small>
          </article>
        ))}
        {announcements.length > 1 && (
          <button type="button" className="ann-more" onClick={() => setAll(value => !value)} aria-expanded={all}>
            {all ? "إظهار أقل" : "رسائل أخرى"}<ChevronDown aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}
