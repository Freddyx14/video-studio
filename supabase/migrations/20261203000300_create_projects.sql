-- A project is one video: its storyboard, its visual plan and the user's sign-off.
-- `revision` goes up by one on every storyboard change; the approval names the
-- revision the user approved, so an edit before the first video needs a new one.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  name text not null check (name ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  storyboard jsonb not null default '{}'::jsonb check (jsonb_typeof(storyboard) = 'object'),
  plan jsonb check (plan is null or jsonb_typeof(plan) = 'object'),
  revision integer not null default 1,
  approved_revision integer,
  approved_at timestamptz,
  -- Set when the first video is made. From then on edits need no new approval.
  made_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);

alter table public.projects enable row level security;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- Every saved storyboard, so a change can be looked at again or undone.
create table public.project_revisions (
  project_id uuid not null references public.projects (id) on delete cascade,
  revision integer not null,
  storyboard jsonb not null,
  plan jsonb,
  -- Where the change came from: web, mcp or api.
  source text not null default 'api',
  created_at timestamptz not null default now(),
  primary key (project_id, revision)
);

alter table public.project_revisions enable row level security;
