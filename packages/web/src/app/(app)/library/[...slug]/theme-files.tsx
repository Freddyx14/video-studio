'use client';

import { Badge, Button, Card, FileInput, Group, Select, Skeleton, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, unwrap } from '@/lib/api';
import { libraryKeys } from '@/lib/queries/library';

const filesQuery = (slug: string) =>
  queryOptions({
    queryKey: [...libraryKeys.theme(slug), 'files'] as const,
    queryFn: () => unwrap(api.library.listThemeFiles({ params: { slug } })),
  });

const PIECE_CATEGORIES = ['overlays', 'text', 'd3', 'three', 'scenes', 'panels', 'hud'];
const idOf = (text: string) => text.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const safeName = (name: string) => name.replace(/[^A-Za-z0-9_.-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '').slice(-77);

/** The fonts (and, where allowed, pieces) a user has added to their own theme. */
export function ThemeFiles({ slug }: { slug: string }) {
  const queryClient = useQueryClient();
  const files = useQuery(filesQuery(slug));
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string | null>('overlays');
  // Removing a file cannot be taken back: ask once, in place.
  const [asking, setAsking] = useState<string | null>(null);

  const isPiece = file?.name.toLowerCase().endsWith('.js') ?? false;
  const refresh = () => queryClient.invalidateQueries({ queryKey: libraryKeys.theme(slug) });

  const add = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose a file first.');
      const fileName = safeName(file.name);
      const { file: record, upload } = await unwrap(
        api.library.addThemeFile({
          params: { slug },
          body: isPiece
            ? { kind: 'piece', category: category ?? 'overlays', itemId: idOf(file.name), name: name.trim() || idOf(file.name), fileName }
            : { kind: 'font', itemId: idOf(name || file.name), name: name.trim(), fileName, weights: /variable/i.test(file.name) ? [100, 900] : [400] },
        }),
      );
      // The bytes go straight to storage, not through the API.
      const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file });
      if (!sent.ok) {
        await api.library.deleteThemeFile({ params: { slug, id: record.id } });
        throw new Error('The upload did not go through. Try again.');
      }
      return unwrap(api.library.completeThemeFile({ params: { slug, id: record.id } }));
    },
    onSuccess: async () => {
      setFile(null);
      setName('');
      notifications.show({ message: 'Added to the theme.' });
      await refresh();
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(api.library.deleteThemeFile({ params: { slug, id } })),
    onSuccess: refresh,
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  if (files.isPending) return <Skeleton h={120} />;
  if (files.isError) {
    return (
      <Group gap="sm">
        <Text size="sm" c="red">
          Your fonts and pieces could not be loaded.
        </Text>
        <Button size="compact-sm" variant="default" onClick={() => void files.refetch()}>
          Try again
        </Button>
      </Group>
    );
  }
  const piecesAllowed = files.data.codeAllowed;

  function submit(event: FormEvent) {
    event.preventDefault();
    add.mutate();
  }
  return (
    <Card>
      <Stack gap="sm">
        <div>
          <Text fw={700}>{piecesAllowed ? 'What this theme adds' : 'Your fonts'}</Text>
          <Text size="sm" c="dimmed">
            Add a font, then name its family in the theme’s look. {piecesAllowed && 'A piece is a .js file that draws one graphic. Your agent adds the rest: transitions, effects, animations, a kit.'}
          </Text>
        </div>
        {files.data.files.map((entry) => (
          <Group key={entry.id} justify="space-between" wrap="nowrap">
            <Group gap="xs" style={{ minWidth: 0 }}>
              <Badge variant="default">{entry.kind}</Badge>
              <Text truncate>{entry.kind === 'piece' || entry.kind === 'lottie' ? `${entry.category}/${entry.itemId}` : entry.kind === 'kit' ? 'Its own kit' : entry.kind === 'captions' ? 'Its own caption styles' : entry.kind === 'effects' ? 'Its own effects' : entry.kind === 'transitions' ? 'Its own transitions' : entry.name}</Text>
              <Text size="xs" c="dimmed" truncate>
                {entry.fileName}
                {entry.status === 'pending' ? ' · not uploaded' : ''}
              </Text>
            </Group>
            {asking === entry.id ? (
              <Group gap={4} wrap="nowrap">
                <Button size="compact-sm" color="red" data-danger loading={remove.isPending && remove.variables === entry.id} onClick={() => remove.mutate(entry.id)}>
                  Remove
                </Button>
                <Button size="compact-sm" variant="default" onClick={() => setAsking(null)}>
                  Keep
                </Button>
              </Group>
            ) : (
              <Button size="compact-sm" variant="default" c="red" onClick={() => setAsking(entry.id)}>
                Remove
              </Button>
            )}
          </Group>
        ))}
        <form onSubmit={submit}>
          <Group align="flex-end">
            <FileInput
              label="File"
              placeholder={piecesAllowed ? '.ttf, .otf, .woff2 or .js' : '.ttf, .otf or .woff2'}
              accept={piecesAllowed ? '.ttf,.otf,.woff2,.js' : '.ttf,.otf,.woff2'}
              value={file}
              onChange={setFile}
              clearable
              w={260}
            />
            <TextInput label={isPiece ? 'Name' : 'Font family'} placeholder={isPiece ? 'My card' : 'Sora'} required={!isPiece} maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} w={200} />
            {isPiece && <Select label="Category" data={PIECE_CATEGORIES} value={category} onChange={setCategory} allowDeselect={false} w={150} />}
            <Button type="submit" variant="default" loading={add.isPending} disabled={!file || (!isPiece && !name.trim())}>
              Add
            </Button>
          </Group>
        </form>
      </Stack>
    </Card>
  );
}
