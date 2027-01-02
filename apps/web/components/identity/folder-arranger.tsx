"use client";

import { FOLDER_ICONS, folderId, folderListId, inHerOrder, subfoldersOf, topFolders, type Appearance, type FolderDef, type FolderLayout, type FolderScope, type Library } from "@rasd/schemas";
import { ArrowDown, ArrowUp, Palette, Pin, PinOff } from "lucide-react";
import { useState } from "react";
import { ColorPicker } from "./controls";
import { ICONS } from "./icons";

export type FolderParts = Pick<Appearance, "folders" | "order" | "pins">;
type Props = { layout: FolderLayout; scope: FolderScope; value: FolderParts; library: Pick<Library, "hiddenIcons">; onChange: (parts: Partial<FolderParts>) => void };

/**
 * How her folders look: colour, icon, place and pin of each one. Only the drawing changes — names, contents, paths and links
 * belong to the folders themselves and are not touched here.
 */
export function FolderArranger({ layout, scope, value, library, onChange }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const inSchool = scope === "school";

  const list = (folders: readonly FolderDef[], parent: string | null) => {
    const listId = folderListId(scope, parent);
    const ordered = inHerOrder(folders, value.order[listId]);
    const move = (index: number, by: number) => {
      const keys = ordered.map(folder => folder.key);
      [keys[index], keys[index + by]] = [keys[index + by], keys[index]];
      onChange({ order: { ...value.order, [listId]: keys } });
    };
    return (
      <ul className={`arr${parent ? " is-sub" : ""}`}>
        {ordered.map((folder, index) => {
          const id = folderId(scope, folder.key);
          const look = value.folders[id] ?? {};
          const Icon = ICONS[look.icon ?? (folder.kind === "schools" ? "school" : "folder")];
          const pinned = value.pins.includes(id);
          const set = (change: { color?: string; icon?: string }) => {
            const next = Object.fromEntries(Object.entries({ ...look, ...change }).filter(([, item]) => item));
            const folders = { ...value.folders, [id]: next };
            if (!Object.keys(next).length) delete folders[id];
            onChange({ folders });
          };
          const subfolders = parent ? [] : subfoldersOf(layout, folder.key, inSchool);
          return (
            <li key={folder.key}>
              <div className="arr-row">
                <span className="fb-tile-icon" style={look.color ? { background: `${look.color}24`, color: look.color } : undefined} aria-hidden><Icon /></span>
                <b>{folder.label}</b>
                <button type="button" className="btn btn-ghost btn-icon" disabled={!index} onClick={() => move(index, -1)} aria-label={`تقديم ${folder.label}`} title="أعلى"><ArrowUp aria-hidden /></button>
                <button type="button" className="btn btn-ghost btn-icon" disabled={index === ordered.length - 1} onClick={() => move(index, 1)} aria-label={`تأخير ${folder.label}`} title="أسفل"><ArrowDown aria-hidden /></button>
                <button type="button" className={`btn btn-ghost btn-icon${pinned ? " is-on" : ""}`} aria-pressed={pinned} title={pinned ? "إلغاء التثبيت" : "تثبيت في المفضلة"}
                  aria-label={`${pinned ? "إلغاء تثبيت" : "تثبيت"} ${folder.label}`}
                  onClick={() => onChange({ pins: pinned ? value.pins.filter(item => item !== id) : [...value.pins, id] })}>
                  {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
                </button>
                <button type="button" className={`btn btn-ghost btn-icon${editing === id ? " is-on" : ""}`} aria-expanded={editing === id} title="اللون والأيقونة"
                  aria-label={`لون وأيقونة ${folder.label}`} onClick={() => setEditing(current => (current === id ? null : id))}><Palette aria-hidden /></button>
              </div>
              {editing === id && (
                <div className="arr-edit">
                  <ColorPicker label="لون المجلد" value={look.color} onChange={color => set({ color })} onClear={() => set({ color: undefined })} />
                  <div className="ctl" role="group" aria-label="أيقونة المجلد">
                    <span className="field-label">الأيقونة</span>
                    <div className="ctl-icons">
                      {FOLDER_ICONS.filter(icon => !library.hiddenIcons.includes(icon.key)).map(icon => {
                        const Drawing = ICONS[icon.key];
                        const on = (look.icon ?? "folder") === icon.key;
                        return <button key={icon.key} type="button" aria-pressed={on} className={on ? "is-on" : ""} title={icon.label} aria-label={icon.label} onClick={() => set({ icon: icon.key === "folder" && folder.kind !== "schools" ? undefined : icon.key })}><Drawing aria-hidden /></button>;
                      })}
                    </div>
                  </div>
                </div>
              )}
              {subfolders.length > 0 && list(subfolders, folder.key)}
            </li>
          );
        })}
      </ul>
    );
  };
  return list(topFolders(layout, inSchool), null);
}
