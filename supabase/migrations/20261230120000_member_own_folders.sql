-- A member adds folders of her own to ملف الإنجاز (Dec 2026), beside the ones رئيسة النطاق gives her. `own` marks them:
-- she may rename and delete only these, and «توحيد المجلدات» neither removes them nor copies them to another member.
alter table public.folders add column own boolean not null default false;
