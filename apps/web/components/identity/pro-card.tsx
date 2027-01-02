"use client";

import type { ProfessionalCard } from "@rasd/schemas";
import { ChevronDown, Pencil } from "lucide-react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { initialsOf } from "../../lib/chat/helpers";
import { ar } from "../../lib/format";
import { ornament } from "../../lib/identity/art";
import { usePicture } from "../../lib/identity/images";
import { ICONS } from "./icons";

/** Her photo, the symbol she chose, or her initials. */
export function Portrait({ name, photoId, avatarIcon, className = "" }: { name: string; photoId: string | null; avatarIcon: string | null; className?: string }) {
  const photo = usePicture(photoId);
  const Icon = avatarIcon ? ICONS[avatarIcon] : undefined;
  return <span className={`portrait ${className}`} aria-hidden>{photo ? <img src={photo} alt="" /> : Icon ? <Icon /> : initialsOf(name)}</span>;
}

export type Statements = { vision: string; mission: string; values: string };
export function StatementList({ vision, mission, values, labels = ["الرؤية", "الرسالة", "القيم"] }: Statements & { labels?: [string, string, string] }) {
  const items = [[labels[0], vision], [labels[1], mission], [labels[2], values]].filter(([, text]) => text);
  return <dl className="pc-words">{items.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>;
}

type Props = {
  name: string; title: string; role: string; scope: string; schoolYear: string; updated: string; card: ProfessionalCard;
  /** Where she edits it; absent when someone else is looking. */
  editHref?: string;
  open?: boolean;
  labels?: [string, string, string];
  children?: ReactNode;
};

/** البطاقة التعريفية المهنية: short on the page; the vision, mission and values open inside it. */
export function ProCard({ name, title, role, scope, schoolYear, updated, card, editHref, open: startOpen = false, labels, children }: Props) {
  const [open, setOpen] = useState(startOpen);
  const cover = usePicture(card.coverId);
  const hasWords = Boolean(card.vision || card.mission || card.values);
  return (
    <section className="pc" aria-label="البطاقة التعريفية">
      <div className={`pc-cover${cover ? " has-picture" : ""}`} style={cover ? { backgroundImage: `url("${cover}")` } : undefined}>
        {!cover && <span style={ornament("mosaic", "#ffffff24")} aria-hidden />}
      </div>
      <div className="pc-main">
        <Portrait name={name} photoId={card.photoId} avatarIcon={card.avatarIcon} />
        <div className="pc-id">
          <h2>{name}</h2>
          <p>{[title, title === role ? "" : role].filter(Boolean).join(" · ")}</p>
          <small>{[scope, schoolYear && `العام الدراسي ${ar(schoolYear)}هـ`].filter(Boolean).join(" · ")}</small>
        </div>
        {editHref && <Link href={editHref} className="btn btn-icon btn-ghost pc-edit" aria-label="تعديل البطاقة التعريفية" title="تعديل البطاقة"><Pencil aria-hidden /></Link>}
      </div>
      {card.quote && <p className="pc-quote">{card.quote}</p>}
      {open && hasWords && <StatementList {...card} labels={labels} />}
      <footer className="pc-foot">
        <small>{updated}</small>
        {card.signature && <span className="pc-signature" title="توقيع مهني">{card.signature}</span>}
        {hasWords && (
          <button type="button" className="pc-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open}>
            {open ? "إخفاء" : "الرؤية والرسالة والقيم"}<ChevronDown aria-hidden />
          </button>
        )}
      </footer>
      {children}
    </section>
  );
}
