-- Files a user adds to one of their own themes: fonts, and (where the operator
-- allows it) pieces. A piece is JavaScript the renderer runs, so it is only
-- accepted when the service is configured to allow it.
create table public.theme_files (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  owner_id uuid not null references public.users (id) on delete cascade,
  kind text not null check (kind in ('font', 'piece')),
  -- 'fonts' for a font; for a piece, the category it joins (overlays, text, …).
  category text not null check (category ~ '^[a-z0-9]{2,20}$'),
  item_id text not null check (item_id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 600),
  -- A font's family and weight range.
  meta jsonb not null default '{}'::jsonb,
  file_name text not null check (file_name ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$'),
  storage_key text not null unique,
  bytes bigint,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now(),
  unique (theme_id, category, item_id)
);

alter table public.theme_files enable row level security;
