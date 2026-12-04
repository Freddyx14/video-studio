-- Starting a project from one of the open-source repo's worked examples (examples/<id>/), files and all.
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace', 'lean', 'carousel', 'transcribe', 'qa', 'combine', 'trial', 'example'));
