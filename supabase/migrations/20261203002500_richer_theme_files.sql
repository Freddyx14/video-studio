-- What else an open-source theme folder holds, for a user's own theme: a kit of its own (kit.js), caption styles
-- (captions/styles.js), Lottie animations (lottie/animations/<id>.json) and painted art (art/<file>).
alter table public.theme_files drop constraint theme_files_kind_check;
alter table public.theme_files add constraint theme_files_kind_check check (kind in ('font', 'piece', 'shader', 'kit', 'captions', 'lottie', 'art'));
