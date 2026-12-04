-- The brand brief the writing skills share (what the user sells, who buys, their
-- voice): the hosted home of the open-source repo's brand-brief.md.
alter table public.users add column brand_brief text check (char_length(brand_brief) <= 20000);

-- Capturing a web page as a source for a storyboard, and measuring a style from a reel.
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style'));
