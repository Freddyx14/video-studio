-- Reference styles: looks measured from reels the user likes, kept by name (the open-source style/references/<name>/).
-- One of them becomes the user's style profile with "use"; a storyboard may also name one directly.
create table public.user_styles (
  owner_id uuid not null references public.users (id) on delete cascade,
  name text not null check (name ~ '^[a-z0-9][a-z0-9-]{0,39}$' and name <> 'profile'),
  style jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, name)
);
create trigger user_styles_set_updated_at before update on public.user_styles for each row execute function public.set_updated_at();
alter table public.user_styles enable row level security;
