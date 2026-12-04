-- Putting a video away without deleting it, as the open-source "archived.json" does: it leaves the
-- list of videos and folds under "Archived".
alter table public.projects add column archived_at timestamptz;
