-- Keys for calling the API and the MCP server without a browser session.
-- Only a SHA-256 hash is stored; the key itself is shown once, when it is made.

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- The first characters of the key, so a person can tell their keys apart.
  prefix text not null,
  key_hash text not null unique,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index api_keys_user_id_idx on public.api_keys (user_id);

alter table public.api_keys enable row level security;
