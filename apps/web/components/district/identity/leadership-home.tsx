"use client";

import { schoolDay, scopeNameOf, type TeamCard } from "@rasd/schemas";
import { ChevronLeft, CircleAlert, RefreshCw, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, errorText, redirectIfSignedOut } from "../../../lib/api";
import { ar, counted, firstName, relativeTime } from "../../../lib/format";
import { Hero } from "../../identity/hero";
import { Letterhead } from "../../identity/letterhead";
import { Portrait, ProCard } from "../../identity/pro-card";
import { useIdentity } from "../../identity/provider";
import { useHead } from "../session";
import { AnnouncementsBox } from "./announcements-box";

const MEMBERS = { one: "عضوة واحدة", two: "عضوتان", few: "عضوات", many: "عضوة" };

/** الواجهة القيادية: the official letterhead, today, the scope's card and messages, and the whole team as equal cards. */
export function LeadershipHome() {
  const head = useHead();
  const { institution, years, today, card, statement } = useIdentity().identity;
  const title = head.title || "رئيسة النطاق";
  return (
    <div className="d-page lead">
      <Letterhead formal />
      <Hero name={firstName(head.name)} />
      <AskAssistant />
      <div className="lead-two">
        <ProCard name={head.name} title={title} role={title} scope={scopeNameOf(institution.lines)} schoolYear={schoolDay(years, today).hijri} updated=""
          card={{ ...card, ...statement }} labels={["رؤية النطاق", "رسالة النطاق", "قيم النطاق"]} editHref="/district/appearance" open />
        <AnnouncementsBox />
      </div>
      <Team />
    </div>
  );
}

/** Her assistant, one line away: the question opens in a new conversation. */
function AskAssistant() {
  const router = useRouter();
  const [text, setText] = useState("");
  const ask = (event: FormEvent) => {
    event.preventDefault();
    router.push(text.trim() ? `/district?q=${encodeURIComponent(text.trim())}&send=1` : "/district");
  };
  return (
    <form className="lead-ask" onSubmit={ask}>
      <input className="input" value={text} onChange={event => setText(event.target.value)} placeholder="اسألي المساعد عن الفريق أو المدارس" aria-label="سؤال للمساعد" />
      <button type="submit" className="btn btn-primary"><Sparkles aria-hidden />اسألي</button>
    </form>
  );
}

function Team() {
  const [team, setTeam] = useState<TeamCard[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setTeam(await api.get<TeamCard[]>("/district/leadership")); setError(""); }
    catch (reason) { if (!redirectIfSignedOut(reason)) setError(errorText(reason)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <section className="lead-box" aria-labelledby="lead-team">
      <div className="lead-head">
        <h2 id="lead-team">أعضاء الفريق التنفيذي {team && <small>({counted(team.length, MEMBERS)})</small>}</h2>
        <Link href="/district/team" className="btn btn-ghost btn-sm">الفريق والأرقام<ChevronLeft aria-hidden /></Link>
      </div>
      {error && !team ? (
        <div className="empty"><CircleAlert /><b>تعذّر تحميل الفريق</b><span>{error}</span><button className="btn btn-primary" onClick={() => void load()}><RefreshCw /> إعادة المحاولة</button></div>
      ) : !team ? (
        <div className="lead-team" aria-label="جارٍ التحميل">{[0, 1, 2, 3, 4, 5].map(index => <i key={index} className="skeleton" style={{ height: 196 }} />)}</div>
      ) : team.length ? (
        <ul className="lead-team">{team.map(member => <li key={member.id}><MemberTile member={member} /></li>)}</ul>
      ) : <div className="empty"><Users /><b>لا توجد مشرفات بعد</b></div>}
    </section>
  );
}

/** The same card for every member: who she is and plain facts. No percentages, colours or marks that compare them. */
function MemberTile({ member }: { member: TeamCard }) {
  return (
    <Link href={`/district/team/${member.id}`} className="lead-card">
      <div className="lead-card-top">
        <Portrait name={member.name} photoId={member.photoId} avatarIcon={member.avatarIcon} />
        <div><b>{member.name}</b><small>{member.title || "عضو الفريق التنفيذي"}</small></div>
      </div>
      <dl className="lead-facts">
        <div><dt>المجلدات</dt><dd>{ar(member.folderCount)}</dd></div>
        <div><dt>الوثائق</dt><dd>{ar(member.documentCount)}</dd></div>
        <div><dt>المدارس</dt><dd>{ar(member.schoolCount)}</dd></div>
      </dl>
      <div className="lead-card-foot">
        <small>{member.lastActivityAt ? `آخر تحديث: ${relativeTime(member.lastActivityAt)}` : "آخر تحديث: —"}</small>
        <span>الملف الإشرافي<ChevronLeft aria-hidden /></span>
      </div>
    </Link>
  );
}
