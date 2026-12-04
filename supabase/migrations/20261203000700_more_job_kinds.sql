-- The rest of the pipeline's commands as jobs: re-make one section of a finished
-- video, undo that, trim stretches out, cut a recorded voiceover to the script,
-- and build a project from a template.
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template'));
