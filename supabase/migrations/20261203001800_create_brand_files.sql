-- The Personal Brand OS workspace of the open-source repo (skills/personal-brand-os): a user's weekly
-- calendars and posts, carousel slides, saved carousel and video styles, references and raw clips.
-- There it is a folder on the user's machine; here each file is an object in storage, named by its path.
create table public.brand_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  path text not null check (path ~ '^(references|raw-videos|style|weeks)(/[A-Za-z0-9_][A-Za-z0-9_.-]{0,80}){1,5}$'),
  storage_key text not null unique,
  content_type text not null,
  bytes bigint,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, path)
);
create index brand_files_owner on public.brand_files (owner_id, path);
create trigger brand_files_set_updated_at before update on public.brand_files for each row execute function public.set_updated_at();

alter table public.brand_files enable row level security;
