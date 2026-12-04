-- A theme's own shader transitions: GLSL written by the user's agent, run by the
-- renderer's shader engine between two shots.
alter table public.theme_files drop constraint theme_files_kind_check;
alter table public.theme_files add constraint theme_files_kind_check check (kind in ('font', 'piece', 'shader'));

-- Shader transitions are named with underscores, as the built-in ones are (punch_zoom).
alter table public.theme_files drop constraint theme_files_item_id_check;
alter table public.theme_files add constraint theme_files_item_id_check check (item_id ~ '^[a-z0-9][a-z0-9_-]{0,39}$');
