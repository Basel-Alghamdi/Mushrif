-- الهوية البصرية (Jan 2027): the institutional letterhead, each user's own look and professional card, seasonal occasions,
-- the school calendar and general announcements.
-- Additive only: new tables and one new column. No existing row, file, folder or name is changed, and the previous version of
-- the platform keeps working on this schema, so going back is a redeploy.
-- The registers (occasions, calendar) are filled by the API from @rasd/schemas the first time a scope opens them.

-- مسؤول النظام: manages the identity, calendar and occasions. It gives no access to members' files.
alter table public.profiles add column platform_admin boolean not null default false;
update public.profiles set platform_admin = true where role = 'head' and deleted_at is null;

-- Pictures of the look (never the files of ملف الإنجاز, which stay in attachments). owner_id null = the platform's own.
create table public.images (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id),
  owner_id uuid references public.profiles (id) on delete cascade,
  purpose text not null check (purpose in ('avatar', 'cover', 'background', 'school', 'logo', 'occasion', 'library')),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  width integer not null check (width between 1 and 8000),
  height integer not null check (height between 1 and 8000),
  size_bytes integer not null check (size_bytes > 0),
  storage_path text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index images_owner_idx on public.images (owner_id, created_at desc) where deleted_at is null;

-- One row per user: settings follow her to every device. Checked by normalizeAppearance() in @rasd/schemas.
create table public.user_appearance (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.professional_cards (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  vision text not null default '' check (char_length(vision) <= 600),
  mission text not null default '' check (char_length(mission) <= 600),
  core_values text not null default '' check (char_length(core_values) <= 600),
  quote text not null default '' check (char_length(quote) <= 240),
  signature text not null default '' check (char_length(signature) <= 80),
  avatar_icon text check (avatar_icon ~ '^[a-z-]{1,30}$'),
  photo_id uuid references public.images (id) on delete set null,
  cover_id uuid references public.images (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.district_identity (
  district_id uuid primary key references public.districts (id),
  letterhead text[] not null check (cardinality(letterhead) between 1 and 7),
  ministry_logo_id uuid references public.images (id) on delete set null,
  platform_logo_id uuid references public.images (id) on delete set null,
  vision text not null default '' check (char_length(vision) <= 1000),
  mission text not null default '' check (char_length(mission) <= 1000),
  core_values text not null default '' check (char_length(core_values) <= 1000),
  phrases jsonb not null check (jsonb_typeof(phrases) = 'object'),
  library jsonb not null default '{}'::jsonb check (jsonb_typeof(library) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id),
  hijri text not null check (char_length(hijri) between 1 and 20),
  gregorian text not null check (char_length(gregorian) between 1 and 20),
  terms jsonb not null default '[]'::jsonb check (jsonb_typeof(terms) = 'array'),
  holidays jsonb not null default '[]'::jsonb check (jsonb_typeof(holidays) = 'array'),
  events jsonb not null default '[]'::jsonb check (jsonb_typeof(events) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index academic_years_district_idx on public.academic_years (district_id) where deleted_at is null;

create table public.occasions (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id),
  seed_key text, -- set on the register's own occasions, so they are added once
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null check (category in ('national', 'religious', 'academic', 'professional')),
  schedule jsonb not null check (jsonb_typeof(schedule) = 'object'),
  shift_days smallint not null default 0 check (shift_days between -3 and 3),
  mode text not null default 'auto' check (mode in ('auto', 'on', 'off')),
  priority smallint not null default 50 check (priority between 1 and 100),
  phrase text not null default '' check (char_length(phrase) <= 240),
  primary_color text not null check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text not null check (secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  ornament text not null default 'none' check (ornament ~ '^[a-z]{1,20}$'),
  cover_id uuid references public.images (id) on delete set null,
  logo_id uuid references public.images (id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (district_id, seed_key)
);
create index occasions_district_idx on public.occasions (district_id, sort_order) where deleted_at is null;

-- From رئيسة النطاق or her deputy to the whole team (never to one member).
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts (id),
  author_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('welcome', 'national', 'eid', 'thanks', 'motivation', 'guidance', 'yearStart', 'yearEnd', 'exams', 'return')),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_on >= starts_on)
);
create index announcements_district_idx on public.announcements (district_id, ends_on desc) where deleted_at is null;

do $$
declare t text;
begin
  foreach t in array array['user_appearance', 'professional_cards', 'district_identity', 'academic_years', 'occasions', 'announcements'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function app.touch_updated_at()', t);
  end loop;
  -- API only: no policy = no direct access for signed-in users.
  foreach t in array array['images', 'user_appearance', 'professional_cards', 'district_identity', 'academic_years', 'occasions', 'announcements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
