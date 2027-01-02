"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Announcements } from "../../components/identity/announcements";
import { Hero } from "../../components/identity/hero";
import { useMember } from "../../components/member/context";
import { MemberCard } from "../../components/member/member-card";
import { displayName } from "../../components/member/model";
import { AbsenceCard, AttendanceCard, RecentVisits, SetupCard } from "../../components/member/today";
import { VisitSheet } from "../../components/member/visits";
import { firstName } from "../../lib/format";

export default function TodayPage() {
  const { me, ws } = useMember();
  const [logging, setLogging] = useState(false);

  return (
    <div className="m-page">
      <Hero name={firstName(displayName(ws, me.name))} />
      <Announcements />
      <MemberCard editable />
      <SetupCard />
      <AbsenceCard />
      <AttendanceCard />
      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => setLogging(true)}>
        <Plus aria-hidden />سجّلي زيارة
      </button>
      <RecentVisits />
      {logging && <VisitSheet onClose={() => setLogging(false)} />}
    </div>
  );
}
