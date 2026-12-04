-- Two more open-source commands as jobs: `combine` (the video without the narrate and check steps around it, with
-- its --partial and --all) and the theme trial (pipeline/theme-test.mjs: a plain script into a storyboard in a theme).
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace', 'lean', 'carousel', 'transcribe', 'qa', 'combine', 'trial'));
