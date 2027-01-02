"use client";

import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { folderId, inHerOrder } from "@rasd/schemas";
import { filesCount, schoolFolderCounts, tileColor } from "../../../../components/files/folder-browser";
import { useActions } from "../../../../components/member/actions";
import { useMember } from "../../../../components/member/context";
import { SEP } from "../../../../components/member/model";
import { SchoolBadge, SchoolLookEditor } from "../../../../components/member/school-look";
import { useIdentity } from "../../../../components/identity/provider";
import { ICONS } from "../../../../components/identity/icons";
import { SchoolEditor } from "../../../../components/member/school-editor";
import { ConfirmDelete } from "../../../../components/member/ui";

export default function SchoolPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, documents } = useMember();
  const { removeSchool } = useActions();
  const { appearance } = useIdentity();
  const school = ws.schools.find(item => item.id === id);

  const back = <Link href="/cluster/schools" className="m-back"><ArrowRight aria-hidden />مدارسي</Link>;

  if (!school) {
    return (
      <div className="m-page">
        {back}
        <p className="m-lead">لم نجد هذه المدرسة — ربما حُذفت.</p>
        <Link href="/cluster/schools" className="btn btn-primary btn-lg btn-block">قائمة مدارسي</Link>
      </div>
    );
  }

  const remove = () => {
    router.replace("/cluster/schools");
    void removeSchool(school);
  };
  const folders = inHerOrder(schoolFolderCounts(documents, school.id, ws.folders), appearance.order.school);

  return (
    <div className="m-page">
      {back}
      <header className="card m-school-hero">
        <SchoolBadge school={school} large />
        <div><h1>{school.name || "مدرسة بدون اسم"}</h1><p className="m-muted">{[school.stage, school.area].filter(Boolean).join(SEP)}</p></div>
      </header>
      <SchoolEditor school={school} />
      {/* Without «مدارس المشرفة» (رئيسة النطاق removed it) her schools have no folders. */}
      {folders.length > 0 && (
        <section className="fb-school-folders" aria-labelledby="school-files">
          <h2 id="school-files">ملفات المدرسة</h2>
          <div className={`fb-grid is-${appearance.folderView} is-${appearance.cardSize}`}>
            {folders.map(folder => {
              const look = appearance.folders[folderId("school", folder.key)];
              const Icon = ICONS[look?.icon ?? "folder"];
              return (
              <Link key={folder.key} href={`/cluster/files?s=${school.id}&f=${folder.key}`} className={`fb-tile${look?.color ? " is-colored" : ""}`} style={tileColor(look?.color)}>
                <span className="fb-tile-icon" aria-hidden><Icon /></span>
                <span className="fb-tile-text"><b>{folder.label}</b><small>{filesCount(folder.count)}</small></span>
                <ChevronLeft className="fb-tile-go" aria-hidden />
              </Link>
              );
            })}
          </div>
        </section>
      )}
      <SchoolLookEditor schoolId={school.id} />
      <div className="m-done-row">
        <Link href="/cluster/schools" className="btn btn-primary btn-lg"><Check aria-hidden />تم</Link>
        <ConfirmDelete variant="link" label="حذف هذه المدرسة" confirmLabel="نعم، احذفيها" onConfirm={remove} />
      </div>
    </div>
  );
}
