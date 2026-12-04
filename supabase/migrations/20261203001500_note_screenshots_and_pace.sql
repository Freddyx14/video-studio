-- Screenshots the user attaches to a note: pictures of the moment they mean,
-- kept in the project under review-shots/ and named here by path.
alter table public.review_marks
  add column shots jsonb not null default '[]'::jsonb check (jsonb_typeof(shots) = 'array' and jsonb_array_length(shots) <= 8);

-- Measuring a video's pacing in numbers (words per second, how often the picture changes).
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace'));
