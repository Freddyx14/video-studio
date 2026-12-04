-- Two more of the open-source pipeline's commands as jobs: a word-level transcript of a recording
-- (pipeline/transcribe.mjs) and the quality check on its own (pipeline/qa.mjs).
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace', 'lean', 'carousel', 'transcribe', 'qa'));
