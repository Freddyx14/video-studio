-- A private theme can be a whole theme: its own Python effects (effects/theme_effects.py) and its own
-- transitions file (transitions/theme_transitions.py: PALETTE, PIXEL, VERTEX), as a built-in theme folder has.
-- The names each file defines are kept in meta.items, so the checker knows them without running the file.
alter table public.theme_files drop constraint theme_files_kind_check;
alter table public.theme_files add constraint theme_files_kind_check check (kind in ('font', 'piece', 'shader', 'kit', 'captions', 'lottie', 'art', 'effects', 'transitions'));
