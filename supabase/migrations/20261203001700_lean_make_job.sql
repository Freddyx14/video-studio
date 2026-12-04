-- The open-source repo's lean make (pipeline/lean-make.mjs): a fast draw of a talking-head
-- project's graphics over the footage, written to out/lean/cut.mp4 beside the real video.
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace', 'lean'));
