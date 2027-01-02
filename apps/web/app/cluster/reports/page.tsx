"use client";

import { ChevronDown, ClipboardCheck, ClipboardList, FileText, FolderOpen, Plus, Presentation, Target, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMember } from "../../../components/member/context";
import { SEP } from "../../../components/member/model";
import { useSchoolName } from "../../../components/member/today";
import { VisitSheet } from "../../../components/member/visits";
import { ar, relativeTime } from "../../../lib/format";
import { dayOf, gregorianText, hijriText } from "../../../lib/identity/dates";
import type { VisitReport } from "../../../lib/types";

/** An icon for each of the platform's visit types; any type she wrote herself gets the plain one. */
const TYPE_ICONS: Record<string, LucideIcon> = {
  "زيارة صفية": Presentation, "زيارة إشرافية": ClipboardList, "متابعة خطة": Target, "ورشة عمل": Users, "تحقق": ClipboardCheck,
};

/** Her visits. Files (the plans among them) live in ملفاتي, each in its ملف الإنجاز folder. */
export default function ReportsPage() {
  const { visits } = useMember();
  const schoolName = useSchoolName();
  const [logging, setLogging] = useState(false);
  const [openVisit, setOpenVisit] = useState<string | null>(null);

  const items = [...visits].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="m-page m-reports">
      <h1>تقاريري</h1>

      <div className="m-report-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => setLogging(true)}><Plus aria-hidden />سجّلي زيارة</button>
        <Link href="/cluster/files" className="btn btn-secondary btn-lg"><FolderOpen aria-hidden />ملفاتي</Link>
      </div>
      <p className="m-hint">الملفات صارت في «ملفاتي»، كل ملف في مجلده من ملف الإنجاز.</p>

      {items.length === 0 ? (
        <div className="empty"><ClipboardList aria-hidden /><b>لا توجد تقارير بعد</b><span>سجّلي أول زيارة، وستظهر هنا مع تاريخها.</span></div>
      ) : (
        <ul className="m-visits">
          {items.map(visit => {
            const Icon = TYPE_ICONS[visit.type] ?? FileText;
            const day = dayOf(visit.createdAt);
            return (
            <li key={`v-${visit.id}`} className="card m-item">
              <button type="button" className="m-item-main" onClick={() => setOpenVisit(id => (id === visit.id ? null : visit.id))}
                aria-expanded={openVisit === visit.id}>
                <span className="m-item-icon is-visit" aria-hidden><Icon /></span>
                <span className="m-item-text">
                  <b>{visit.type}</b>
                  <span className="m-item-school">{schoolName(visit)}</span>
                  <small>{hijriText(day)} · <bdi dir="ltr">{gregorianText(day)}</bdi> · {relativeTime(visit.createdAt)}</small>
                </span>
                <ChevronDown className="m-exp-chev" aria-hidden />
              </button>
              {openVisit === visit.id && <VisitDetails visit={visit} />}
            </li>
            );
          })}
        </ul>
      )}

      {logging && <VisitSheet onClose={() => setLogging(false)} />}
    </div>
  );
}

/** Older visits may also carry counts and blockers (the sheet no longer asks for them). */
function VisitDetails({ visit }: { visit: VisitReport }) {
  const counts = [
    visit.beneficiaries ? `المستفيدات: ${ar(visit.beneficiaries)}` : "",
    visit.sessions ? `الجلسات: ${ar(visit.sessions)}` : "",
  ].filter(Boolean).join(SEP);
  return (
    <div className="m-item-details">
      {visit.text ? <p><span className="m-muted">الهدف: </span>{visit.text}</p> : <p className="m-muted">لم يُكتب الهدف.</p>}
      {counts && <p className="m-muted">{counts}</p>}
      {visit.blockers && <p className="m-muted">المعوقات: {visit.blockers}</p>}
    </div>
  );
}
