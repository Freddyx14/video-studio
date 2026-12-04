-- Public, read-only home of the built-in library's files (preview clips, sounds,
-- fonts). Filled by `npm run library:upload`; only the secret key can write.
insert into storage.buckets (id, name, public)
values ('library', 'library', true)
on conflict (id) do nothing;
