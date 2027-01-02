// Shapes returned by the Rasd API (dates arrive as ISO strings).
import type { DocumentInfo, EvaluationDomain, ProfessionalCard, EvaluationDomainKey, FolderLayout, KpiScope, SchoolKpi } from "@rasd/schemas";

export type LabelValue = { id: string; label: string; value: string; updatedAt: string };

export type ProfileField = {
  id: string; key: string | null; label: string; value: string; span: 1 | 2;
  type: "text" | "select" | "derived" | "hijri_date"; options: string[]; updatedAt: string;
};

export type StaffTile = { id: string; label: string; value: number; updatedAt: string };
export type LeadershipRole = { id: string; role: string; state: string; updatedAt: string; fields: LabelValue[] };

export type School = {
  id: string; name: string; stage: string; area: string; ministryNo: string; ministryEmail: string;
  educationType: string; specialEdProgram: string; hasGuard: boolean; classes: number; students: number;
  giftedClasses: number; giftedStudents: number; teachesChinese: boolean; tier: string | null; updatedAt: string;
  evaluation: {
    supportType: string; nafesValue: number | null; nafesDirection: string; nafesDelta: string; qudrat: number | null; tahsili: number | null;
    nafesGrade3: number | null; nafesGrade6: number | null; nafesGrade9: number | null;
    /** مجالات التقويم المدرسي by domain key; a domain not filled yet is absent. */
    domains: Partial<Record<EvaluationDomainKey, EvaluationDomain>>;
    externalReportUrl: string; externalReportStatus: string; selfReportUrl: string; importedAt: string | null;
  } | null;
  madrasati: number[];
  discipline: { daily: number; weekly: number; monthly: number; planStatus: string; planUrl: string };
  absenceToday: boolean;
  /** رصد حضور ١٠٠٪ today: yes, no, or null while unanswered. */
  fullAttendanceToday: boolean | null;
  visitCount: number;
  customFields: LabelValue[];
  staffTiles: StaffTile[];
  leadership: LeadershipRole[];
};

export type Plan = { id: string; kind: string; label: string; hint: string; url: string; status: string; updatedAt: string };
export type Program = { id: string; kind: string; label: string; count: number; reportsUrl: string; status: string; updatedAt: string };
export type CustomSection = { id: string; label: string; updatedAt: string; fields: LabelValue[] };

export type Workspace = {
  cluster: {
    id: string; label: string; memberId: string; memberName: string; memberEmail: string; memberPhone: string;
    nafesCardFolderUrl: string; today: string; submittedToday: string | null;
    /** Her own latest audited action (null: none yet). */
    lastActivityAt: string | null;
    memberTitle: string; activated: boolean; lastSignInAt: string | null; documentCount: number;
  };
  profile: ProfileField[];
  schools: School[];
  hiddenSchoolFields: string[];
  plans: Plan[];
  programs: Program[];
  sections: CustomSection[];
  /** ملف الإنجاز: her folders, her schools' folders, and the ones رئيسة النطاق removed. */
  folders: FolderLayout;
  disciplineSupportPlan: { text: string; updatedAt: string | null };
  completion: number;
};

export type Submission = "submitted" | "late" | "missing";

export type MemberSummary = {
  id: string; clusterId: string; name: string; email: string; clusterLabel: string; initials: string; completion: number;
  schoolCount: number; absence: number; discipline: number | null; visits: number; submission: Submission;
  submittedAt: string | null; lastActivityAt: string | null;
  title: string; activated: boolean; lastSignInAt: string | null; documentCount: number;
};

/** GET /district/members/:id (the head's audited view of one member's file). */
export type MemberDetail = {
  summary: MemberSummary; phone: string; workspace: Workspace;
  /** Her files (same as GET /district/members/:id/attachments), sent with the file so the profile opens in one request. */
  documents: DocumentInfo[];
  /** Which register rows she sees (own schools / every school), and the rows that are hers. */
  kpiScope: KpiScope;
  kpis: SchoolKpi[];
  /** رؤيتها ورسالتها وقيمها and her picture, as she filled them. */
  card?: ProfessionalCard;
};

/** GET /member/bootstrap: everything the member app needs to open, in one request. */
export type MemberBootstrap = {
  me: Me;
  workspace: Workspace;
  documents: DocumentInfo[];
  visits: VisitReport[];
  /** "district": she may also see every school's row (GET /cluster/me/kpis, loaded when the page opens). */
  kpiScope: KpiScope;
  /** The register rows that are hers (assigned to her, or one of her schools' ministry numbers): small, always loaded. */
  kpis: SchoolKpi[];
};

export type Invitation = {
  id: string; name: string; email: string; clusterLabel: string; status: "pending" | "expired";
  deliveryStatus: "sending" | "sent" | "link_ready" | "failed"; expiresAt: string; createdAt: string;
};

export type TimelineEntry = {
  id: string; kind: string; title: string; body: string; at: string; source: string; sourceLabel: string; actorName: string; flagged: boolean;
};

/** GET /district/members/:id/visits */
export type MemberVisit = {
  id: string; schoolId: string; schoolName: string; type: string; text: string;
  beneficiaries: number | null; sessions: number | null; blockers: string; source: string; createdAt: string;
};

export type Notification = { id: string; kind: string; text: string; level: "info" | "attention"; readAt: string | null; createdAt: string };

/** GET /auth/me */
export type Me = {
  user: { id: string; name: string; email: string; phone: string; title: string; role: "head" | "member"; clusterLabel: string };
  permissions: string[];
};

/** GET /cluster/me/visits (rows of visit_reports). */
export type VisitReport = {
  id: string; schoolId: string; clusterId: string; memberId: string; type: string; text: string;
  beneficiaries: number | null; sessions: number | null; blockers: string; source: string; createdAt: string;
};
