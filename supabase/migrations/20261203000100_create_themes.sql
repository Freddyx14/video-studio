-- A user's own themes. Each one extends a built-in theme (which ships with the
-- code, not the database) and stores only the settings it changes.

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  title text not null check (char_length(title) between 1 and 80),
  summary text check (char_length(summary) <= 600),
  extends text not null,
  manifest jsonb not null default '{}'::jsonb check (jsonb_typeof(manifest) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

alter table public.themes enable row level security;

create trigger themes_set_updated_at
  before update on public.themes
  for each row execute function public.set_updated_at();
