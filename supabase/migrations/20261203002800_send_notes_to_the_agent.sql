-- Sending notes to the agent: the user presses one button, and the chat that is listening for this project's notes
-- receives them. A note remembers when it was sent and when a chat received it, so one sent while nobody listens
-- waits for the next listener and is not handed out twice.
alter table public.review_marks
  add column sent_at timestamptz,
  add column received_at timestamptz;

-- The one chat that is listening (the newest one), and when it last asked. No id: nobody has listened, or it stopped.
alter table public.projects
  add column listener_id text check (listener_id ~ '^[a-z0-9]{8,40}$'),
  add column listener_seen_at timestamptz;

-- A listener asks every couple of seconds. That is not a change to the video, so it must not move `updated_at`,
-- which orders the user's list of videos.
drop trigger projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row
  when (old.listener_id is not distinct from new.listener_id and old.listener_seen_at is not distinct from new.listener_seen_at)
  execute function public.set_updated_at();
