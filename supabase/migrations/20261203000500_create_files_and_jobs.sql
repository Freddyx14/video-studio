-- Private home of everything that belongs to a user's projects: media they
-- upload and files the render jobs make. Reached only through signed links the
-- API hands out.
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 2147483648)
on conflict (id) do nothing;

-- One row per file of a project. Object storage is the project's durable disk:
-- a job downloads these into a scratch folder, runs, and uploads what changed.
create table public.files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  -- Path inside the project, as a storyboard refers to it.
  path text not null check (
    char_length(path) between 1 and 300
    and path ~ '^[A-Za-z0-9_][A-Za-z0-9_.-]*(/[A-Za-z0-9_][A-Za-z0-9_.-]*)*$'
  ),
  role text not null check (role in ('upload', 'output')),
  storage_key text not null unique,
  content_type text,
  bytes bigint,
  -- An upload is pending until the browser or agent has sent the bytes.
  status text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, path)
);

create index files_owner_id_idx on public.files (owner_id);
alter table public.files enable row level security;

create trigger files_set_updated_at
  before update on public.files
  for each row execute function public.set_updated_at();

-- A piece of work for a worker: stills, the storyboard sketch, the video itself.
-- The queue only carries the id; this row is the record of what happened.
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('stills', 'sketch', 'make', 'cut', 'footage')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  revision integer not null,
  input jsonb not null default '{}'::jsonb,
  step text,
  log text,
  error text,
  result jsonb,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index jobs_project_id_created_at_idx on public.jobs (project_id, created_at desc);
-- One job per project at a time, as the local pipeline's lock file ensured.
create unique index jobs_one_active_per_project_idx on public.jobs (project_id) where status in ('queued', 'running');
alter table public.jobs enable row level security;
