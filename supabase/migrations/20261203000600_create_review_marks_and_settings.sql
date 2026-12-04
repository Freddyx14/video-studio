-- Review marks: what the user wants changed, on one scene of a storyboard before
-- the video is made or on a stretch of the finished video. Ids (m1, m2, …) are
-- never reused within a project, so a mark can be referred to for good.

alter table public.projects add column last_mark integer not null default 0;

create table public.review_marks (
  project_id uuid not null references public.projects (id) on delete cascade,
  number integer not null check (number > 0),
  -- A label a person can read: "claude-edits · hook (0.0–7.3 s)".
  ref text not null default '' check (char_length(ref) <= 200),
  -- The section the mark is in; for a storyboard note, the shot or section id.
  section text not null default '' check (char_length(section) <= 80),
  start_seconds double precision not null check (start_seconds >= 0 and start_seconds <= 36000),
  end_seconds double precision not null check (end_seconds <= 36000),
  kind text not null default 'change' check (kind in ('change', 'cut', 'keep', 'question')),
  status text not null default 'open' check (status in ('open', 'in-progress', 'done')),
  note text not null check (char_length(note) between 1 and 2000),
  reply text not null default '' check (char_length(reply) <= 4000),
  stage text not null default 'video' check (stage in ('video', 'storyboard')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (project_id, number),
  check (end_seconds > start_seconds)
);

alter table public.review_marks enable row level security;

create trigger review_marks_set_updated_at
  before update on public.review_marks
  for each row execute function public.set_updated_at();

-- A user's own settings (name, handle, loudness, voice), laid over the defaults
-- key by key, and their style profile (their look, laid over any theme).
alter table public.users
  add column settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  add column style jsonb check (style is null or jsonb_typeof(style) = 'object');
