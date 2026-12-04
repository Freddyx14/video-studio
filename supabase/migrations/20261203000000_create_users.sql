-- Access model: the API is the only client of this database. Every table has row
-- level security on with no policies, so the publishable key can read and write
-- nothing; the API connects as a privileged role and scopes each query to a user.
--
-- Auth may be a different Supabase project from this one, so user ids are plain
-- uuids with no foreign key to auth.users. A user's row is copied here in one of
-- two ways: by the trigger below when auth and database are the same project, or
-- by the API the first time it sees the user's token when they are not.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.users (
  id uuid primary key,
  email text,
  display_name text check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users enable row level security;

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

create or replace function public.create_user_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger create_user_on_signup
  after insert or update of email on auth.users
  for each row execute function public.create_user_on_signup();
