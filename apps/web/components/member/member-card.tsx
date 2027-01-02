"use client";

import { schoolDay, scopeNameOf } from "@rasd/schemas";
import { relativeTime } from "../../lib/format";
import { ProCard } from "../identity/pro-card";
import { useIdentity } from "../identity/provider";
import { useMember } from "./context";
import { displayName } from "./model";

/** الصفة المهنية on every member's card: the same words for all of them. */
export const TEAM_ROLE = "عضو الفريق التنفيذي";

/** «عضو فريق تنفيذي» as a title says the same thing: the card then shows it once. */
const sameAsRole = (title: string) => /^عضو[ةه]?\s+(ال)?فريق\s+(ال)?تنفيذي$/.test(title.trim());

/** Her professional card, filled from بياناتي and the school calendar. */
export function MemberCard({ editable, open }: { editable?: boolean; open?: boolean }) {
  const { me, ws } = useMember();
  const { institution, years, today, card } = useIdentity().identity;
  const title = ws.profile.find(field => field.key === "title")?.value.trim() || me.title;
  const last = ws.cluster.lastActivityAt;
  return (
    <ProCard name={displayName(ws, me.name)} title={sameAsRole(title) ? TEAM_ROLE : title} role={TEAM_ROLE} scope={scopeNameOf(institution.lines)} schoolYear={schoolDay(years, today).hijri}
      updated={last ? `آخر تحديث للملف الإشرافي: ${relativeTime(last)}` : "لم يُحدّث الملف الإشرافي بعد"} card={card} open={open}
      editHref={editable ? "/cluster/profile#card" : undefined} />
  );
}
