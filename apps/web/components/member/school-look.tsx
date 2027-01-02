"use client";

import { Blocks, BookOpen, GraduationCap, Library, School as SchoolIcon, type LucideIcon } from "lucide-react";
import { errorText } from "../../lib/api";
import { usePicture } from "../../lib/identity/images";
import type { School } from "../../lib/types";
import { tileColor } from "../files/folder-browser";
import { ColorPicker, PictureField } from "../identity/controls";
import { useIdentity, useNotify } from "../identity/provider";
import { Expander } from "./ui";

/** An icon for the school's stage, as she wrote it. */
export function stageIcon(stage: string): LucideIcon {
  if (/طفول|روض/.test(stage)) return Blocks;
  if (/ابتدائي/.test(stage)) return BookOpen;
  if (/متوسط/.test(stage)) return Library;
  if (/ثانوي/.test(stage)) return GraduationCap;
  return SchoolIcon;
}

/** The school's picture if she added one, else its stage's icon — in the colour she gave the card. */
export function SchoolBadge({ school, large }: { school: Pick<School, "id" | "stage">; large?: boolean }) {
  const look = useIdentity().appearance.schools[school.id];
  const picture = usePicture(look?.imageId);
  const Icon = stageIcon(school.stage);
  return <span className={`m-school-badge${large ? " is-large" : ""}${look?.color ? " is-colored" : ""}`} style={tileColor(look?.color)} aria-hidden>{picture ? <img src={picture} alt="" /> : <Icon />}</span>;
}

/** «شكل البطاقة»: optional, saved at once, seen by her only. Nothing of the school's data changes. */
export function SchoolLookEditor({ schoolId }: { schoolId: string }) {
  const { appearance, saveAppearance } = useIdentity();
  const notify = useNotify();
  const look = appearance.schools[schoolId] ?? {};
  const set = async (change: { color?: string; imageId?: string }) => {
    const next = Object.fromEntries(Object.entries({ ...look, ...change }).filter(([, value]) => value));
    const schools = { ...appearance.schools, [schoolId]: next };
    if (!Object.keys(next).length) delete schools[schoolId];
    await saveAppearance({ schools });
  };
  const color = (value?: string) => void set({ color: value }).catch(error => notify(errorText(error), "error"));
  return (
    <Expander title="شكل البطاقة">
      <ColorPicker label="لون البطاقة" value={look.color} onChange={color} onClear={() => color()} />
      <PictureField label="صورة المدرسة" hint="اختيارية، تظهر لك وحدك." purpose="school" wide imageId={look.imageId ?? null}
        onChange={async id => { await set({ imageId: id ?? undefined }); notify(id ? "حُفظت الصورة" : "أُزيلت الصورة"); }} />
    </Expander>
  );
}
