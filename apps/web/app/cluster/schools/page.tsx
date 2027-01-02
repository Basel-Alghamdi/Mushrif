"use client";

import { ChevronLeft, LoaderCircle, Plus, School as SchoolIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useActions } from "../../../components/member/actions";
import { useMember } from "../../../components/member/context";
import { KpiEntry } from "../../../components/member/kpis/member-kpis";
import { NAME_FIELD, principalOf, roleValue, SCHOOL_FORMS, SEP, TEACHERS_TILE, tierPill, tileOf } from "../../../components/member/model";
import { SchoolBadge } from "../../../components/member/school-look";
import { tileColor } from "../../../components/files/folder-browser";
import { useIdentity } from "../../../components/identity/provider";
import type { School } from "../../../lib/types";
import { ar, counted } from "../../../lib/format";

export default function SchoolsPage() {
  const { ws } = useMember();
  const { addSchool } = useActions();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const schools = ws.schools;
  const teachersOf = (index: number) => tileOf(schools[index], TEACHERS_TILE)?.value ?? 0;
  const students = schools.reduce((sum, school) => sum + school.students, 0);
  const teachers = schools.reduce((sum, _, index) => sum + teachersOf(index), 0);

  // Only the name is asked here; the school page opens right after.
  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const id = await addSchool(name);
    setBusy(false);
    if (id) router.push(`/cluster/schools/${id}`);
  };

  return (
    <div className="m-page">
      <header className="m-head">
        <h1>مدارسي</h1>
        {schools.length >= 2 && (
          <p className="m-status">{[counted(schools.length, SCHOOL_FORMS), `${ar(students)} طالبة`, `${ar(teachers)} معلمة`].join(SEP)}</p>
        )}
      </header>

      <KpiEntry />

      {schools.length === 0 && !adding && <div className="empty"><SchoolIcon aria-hidden /><b>لا توجد مدارس بعد</b><span>أضيفي مدارس عنقودك لتثبّتي غيابها وتسجّلي زياراتك.</span></div>}

      {schools.length > 0 && (
        <ul className="m-school-list">
          {schools.map((school, index) => (
            <li key={school.id}>
              <SchoolCard school={school} teachers={teachersOf(index)} />
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <form className="card m-add-row" onSubmit={add}>
          <label className="field-label" htmlFor="new-school">اسم المدرسة</label>
          <div className="m-inline">
            <input id="new-school" className="input" value={name} onChange={event => setName(event.target.value)} autoFocus placeholder="مثال: الابتدائية ١٢٠" />
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy && <LoaderCircle className="m-spin" aria-hidden />}إضافة</button>
          </div>
          <button type="button" className="btn btn-ghost m-cancel" onClick={() => { setAdding(false); setName(""); }}>إلغاء</button>
        </form>
      ) : (
        <button type="button" className={`btn btn-lg btn-block ${schools.length ? "btn-add" : "btn-primary"}`} onClick={() => setAdding(true)}>
          <Plus aria-hidden />أضيفي مدرسة
        </button>
      )}
    </div>
  );
}

/** One school: its picture or stage icon, its name, the principal when known, and the numbers she already entered. */
function SchoolCard({ school, teachers }: { school: School; teachers: number }) {
  const color = useIdentity().appearance.schools[school.id]?.color;
  const principal = principalOf(school);
  const principalName = principal ? roleValue(principal, NAME_FIELD).trim() : "";
  return (
    <Link href={`/cluster/schools/${school.id}`} className={`card m-school-card${color ? " is-colored" : ""}`} style={tileColor(color)}>
      <SchoolBadge school={school} />
      <span className="m-school-main">
        <b>{school.name || "مدرسة بدون اسم"}</b>
        {principalName && <span className="m-school-lead">المديرة: {principalName}</span>}
        <span className="m-school-meta">{[school.stage, `${ar(school.students)} طالبة`, teachers > 0 && `${ar(teachers)} معلمة`].filter(Boolean).join(SEP)}</span>
      </span>
      {school.tier && <span className={`pill ${tierPill(school.tier)}`}>{school.tier}</span>}
      <ChevronLeft className="m-chev" aria-hidden />
    </Link>
  );
}
