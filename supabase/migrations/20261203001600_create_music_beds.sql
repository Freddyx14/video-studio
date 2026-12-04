-- A user's own music beds: tracks they have the right to use, named in a
-- storyboard as "music": {"name": "<id>"}. None ship with the library.
create table public.music_beds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  name text not null check (char_length(name) between 1 and 80),
  file_name text not null check (file_name ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$'),
  storage_key text not null unique,
  -- Where the track's main beat lands, to start the bed there; and its length and mood, for choosing one.
  beat_at double precision check (beat_at >= 0),
  seconds double precision check (seconds > 0),
  mood text check (char_length(mood) <= 120),
  bytes bigint,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);

alter table public.music_beds enable row level security;
