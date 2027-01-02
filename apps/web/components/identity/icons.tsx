import {
  Archive, BookOpen, Briefcase, CalendarDays, ChartColumn, ClipboardList, Compass, Database, FileText, Folder, FolderOpen, GraduationCap, Handshake,
  Heart, Leaf, Lightbulb, Map as MapIcon, Megaphone, PenLine, Presentation, School, ShieldCheck, Target, Users, type LucideIcon,
} from "lucide-react";

/** FOLDER_ICONS and AVATAR_ICONS of @rasd/schemas as drawings. */
export const ICONS: Record<string, LucideIcon> = {
  folder: Folder, "folder-open": FolderOpen, book: BookOpen, graduation: GraduationCap, school: School, chart: ChartColumn, target: Target,
  calendar: CalendarDays, clipboard: ClipboardList, lightbulb: Lightbulb, users: Users, shield: ShieldCheck, pen: PenLine, compass: Compass,
  handshake: Handshake, briefcase: Briefcase, database: Database, presentation: Presentation, megaphone: Megaphone, leaf: Leaf, heart: Heart,
  map: MapIcon, archive: Archive, file: FileText,
};
