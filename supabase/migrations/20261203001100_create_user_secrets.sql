-- A user's own keys for outside services (their ElevenLabs key), so the paid
-- voice is billed to them. Stored sealed: the database never holds the key
-- itself, only ciphertext that the API and the workers can open.
create table public.user_secrets (
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null check (name in ('elevenlabs')),
  sealed text not null,
  -- The last four characters, so the user can tell which key is stored.
  hint text not null check (char_length(hint) <= 8),
  updated_at timestamptz not null default now(),
  primary key (user_id, name)
);

alter table public.user_secrets enable row level security;
