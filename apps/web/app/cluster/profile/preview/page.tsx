"use client";

import { folderPath, isFileFolder } from "@rasd/schemas";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMember } from "../../../../components/member/context";
import { MemberCard } from "../../../../components/member/member-card";
import { isFilled, SEP, TEACHERS_TILE, tileOf } from "../../../../components/member/model";
import { SchoolBadge } from "../../../../components/member/school-look";
import { useSchoolName } from "../../../../components/member/today";
import { Expander } from "../../../../components/member/ui";
import { ar, relativeTime } from "../../../../lib/format";
import { dayOf, gregorianText, hijriText } from "../../../../lib/identity/dates";

/** «معاينة ملفي»: what رئيسة النطاق and her deputy can read in this file, without anything to edit. */
export default function PreviewPage() {
  const { ws, documents, visits } = useMember();
  const schoolName = useSchoolName();
  const filed = documents.filter(file => file.folder && isFileFolder(ws.folders, file.folder, Boolean(file.schoolId)));
  const count = (value: number) => <span className="m-count">({ar(value)})</span>;

  return (
    <div className="m-page">
      <Link href="/cluster/profile" className="m-back"><ArrowRight aria-hidden />بياناتي</Link>
      <header className="m-head">
        <h1>معاينة ملفي</h1>
        <p className="m-status">هكذا تطّلع رئيسة النطاق ومساعدتها على ملفك. ألوانك وخلفيتك تظهر لك وحدك.</p>
      </header>
      <MemberCard open />
      <div className="m-exp-group">
        <Expander title="البيانات">
          <dl className="m-view">
            {ws.profile.map(field => <div key={field.id}><dt>{field.label}</dt><dd>{isFilled(field.value) ? field.value : "—"}</dd></div>)}
          </dl>
        </Expander>
        <Expander title={<>المدارس {count(ws.schools.length)}</>}>
          {ws.schools.length ? (
            <ul className="m-view-list">
              {ws.schools.map(school => (
                <li key={school.id}>
                  <SchoolBadge school={school} />
                  <span><b>{school.name || "مدرسة بدون اسم"}</b><small>{[school.stage, school.area, `${ar(school.students)} طالبة`, `${ar(tileOf(school, TEACHERS_TILE)?.value ?? 0)} معلمة`].filter(Boolean).join(SEP)}</small></span>
                </li>
              ))}
            </ul>
          ) : <p className="m-muted">لا توجد مدارس بعد.</p>}
        </Expander>
        <Expander title={<>ملف الإنجاز {count(documents.length)}</>}>
          {documents.length ? (
            <ul className="m-view-list">
              {documents.slice(0, 30).map(file => <li key={file.id}><span><b><bdi>{file.name}</bdi></b><small>{[folderPath(file, ws.folders), relativeTime(file.createdAt)].join(SEP)}</small></span></li>)}
            </ul>
          ) : <p className="m-muted">لا توجد ملفات بعد.</p>}
          {documents.length > 30 && <p className="m-muted">و{ar(documents.length - 30)} ملفاً آخر في مجلداتها.</p>}
          {filed.length < documents.length && <p className="m-muted">{ar(documents.length - filed.length)} منها في «غير مصنّفة».</p>}
        </Expander>
        <Expander title={<>الزيارات {count(visits.length)}</>}>
          {visits.length ? (
            <ul className="m-view-list">
              {visits.slice(0, 30).map(visit => <li key={visit.id}><span><b>{schoolName(visit)}{SEP}{visit.type}</b><small>{hijriText(dayOf(visit.createdAt))}{SEP}<bdi dir="ltr">{gregorianText(dayOf(visit.createdAt))}</bdi></small>{visit.text && <p>{visit.text}</p>}</span></li>)}
            </ul>
          ) : <p className="m-muted">لا توجد زيارات بعد.</p>}
        </Expander>
      </div>
    </div>
  );
}
