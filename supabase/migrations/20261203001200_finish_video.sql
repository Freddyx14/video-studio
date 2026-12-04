-- "Finish video": the version the user is happy with, frozen as out/final.mp4 so
-- later re-makes never change it. Reopening clears the mark and keeps the file.
alter table public.projects add column finished_at timestamptz;
