-- A quick look at one section without making the whole video, and review stills
-- of a talking-head project (one picture per section, a strip, or chosen moments).
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames'));
