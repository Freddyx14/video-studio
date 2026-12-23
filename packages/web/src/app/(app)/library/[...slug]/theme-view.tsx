'use client';

import type { LibraryItem } from '@contentskills/api-schema';
import { Anchor, Button, Card, Code, Group, Modal, SimpleGrid, Skeleton, Spoiler, Stack, Tabs, Text, TextInput, Title, Slider } from '@mantine/core';
import { useDebouncedValue, useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LoadError } from '@/components/query-state';
import { Swatches } from '@/components/swatches';
import { api, unwrap } from '@/lib/api';
import { env } from '@/lib/env';
import { itemsQuery, libraryKeys, previewLinkQuery, themeHref, themeQuery } from '@/lib/queries/library';
import { ThemeFormModal } from '../theme-form';
import { CaptionCard, ClipCard, kindOf, PictureCard, PieceCard, PreviewStart, SoundCard, useLivePage, VoiceCard } from './cards';
import { CopyRequest, EditableRequest } from './copy-request';
import { categoryRequest, copyOf, displayName, groupName, itemRequest, splitDescription, themeRequest, type ThemeName } from './library-copy';
import { ThemeFiles } from './theme-files';

function Preview({ url, name }: { url: string; name: string }) {
  const path = url.split('?')[0]!.toLowerCase();
  if (/\.(mp4|webm|mov)$/.test(path)) {
    return (
      // Starts muted, as everything on the dashboard does: unmute with the player's own controls.
      <video src={url} muted loop autoPlay controls playsInline aria-label={`Vista previa de ${name}`} style={{ width: '100%', aspectRatio: '9 / 16', objectFit: 'cover', background: 'var(--cs-stage)', borderRadius: 8 }} />
    );
  }
  if (/\.(wav|mp3|ogg|m4a)$/.test(path)) {
    return <audio src={url} controls preload="none" aria-label={`Vista previa de ${name}`} style={{ width: '100%' }} />;
  }
  if (/\.(jpe?g|png|webp|gif)$/.test(path)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} loading="lazy" style={{ width: '100%', borderRadius: 8 }} />;
  }
  return null;
}

/**
 * A piece drawn live by the open-source stage page on the preview origin, with the dashboard's own controls:
 * play or pause, and a slider to look at any moment (the stage page takes {seek} and {play} messages).
 */
function LivePiece({ theme, item }: { theme: string; item: LibraryItem }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const page = useLivePage();
  const [playing, setPlaying] = useState(true);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(1);
  const live = useRef(true);
  live.current = playing;
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== new URL(env.previewUrl).origin) return;
      const data = event.data as { ready?: boolean; duration?: number; t?: number } | null;
      if (data?.ready && typeof data.duration === 'number' && data.duration > 0) setLength(data.duration);
      if (typeof data?.t === 'number' && live.current) setAt(data.t);
    };
    globalThis.addEventListener('message', onMessage);
  return () => globalThis.removeEventListener('message', onMessage);
  }, []);
  if (!env.previewUrl || !item.ref) return null;
  const over = item.extra?.over === true;
  const tell = (message: { play: true } | { seek: number }) => frame.current?.contentWindow?.postMessage(message, new URL(env.previewUrl).origin);
  return (
    <Stack gap="xs">
      <div style={{ position: 'relative', width: '100%', aspectRatio: over || item.extra?.tall === true ? '9 / 16' : '1', background: over ? 'var(--cs-stage)' : 'var(--cs-media)', borderRadius: 12, overflow: 'hidden' }}>
        {over && <video src={`${env.previewUrl}/library/_shared/sample/clip.mp4`} muted loop autoPlay playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        <iframe
          ref={frame}
          src={page(`/library/_shared/stage.html?theme=${encodeURIComponent(theme)}&piece=${encodeURIComponent(item.ref)}${over ? '&clear=1' : ''}`)}
          title={`Vista previa de ${displayName(item)}`}
          tabIndex={-1}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, pointerEvents: 'none' }}
        />
      </div>
      <Group gap="xs" wrap="nowrap">
        <Button
          size="compact-sm"
          variant="default"
          w={64}
          onClick={() => {
            tell(playing ? { seek: at } : { play: true });
            setPlaying(!playing);
          }}
        >
          {playing ? 'Pausa' : 'Reproducir'}
        </Button>
        <Slider
          aria-label="Ver un momento"
          style={{ flex: 1 }}
          size="sm"
          min={0}
          max={length}
          step={0.01}
          value={Math.min(at, length)}
          label={null}
          onChange={(value) => {
            setPlaying(false);
            setAt(value);
            tell({ seek: value });
          }}
        />
        <Text className="cs-count" size="xs" w={44} ta="right">
          {at.toFixed(2)}s
        </Text>
      </Group>
    </Stack>
  );
}

/** What to write in a storyboard to use an item: the same snippets the open-source dashboard copies. */
function snippetOf(category: string, item: LibraryItem): string {
  if (category === 'effects') return `{"effect": {"name": "${item.id}", "amount": 0.4, "where": "in"}}`;
  if (category === 'transitions') return `{"transition": {"name": "${item.id}", "seconds": 0.5}}`;
  if (['moments', 'signature', 'element-fx', 'overlay-fx', 'edit-fx'].includes(category)) return `{"name": "${item.id}", "at": 0, "seconds": 3, "where": "all", "amount": 1, "props": {}}`;
  if (category === 'captions') return `{"captions": "${item.id}"}`;
  if (category === 'sfx') return `{"name": "${item.id}", "at": 0}`;
  return item.ref ? `{"piece": "${item.ref}"}` : `"${item.id}"`;
}

/** Loads a font file under its own family name, so a specimen can be set in it. */
function useFont(family: string | null, url: string | null) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!family || !url || typeof FontFace === 'undefined') return;
    let live = true;
    const face = new FontFace(`cs-specimen-${family}`, `url(${JSON.stringify(url)})`, { weight: '100 900' });
    void face
      .load()
      .then((loaded) => {
        document.fonts.add(loaded);
        if (live) setReady(true);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [family, url]);
  return ready;
}

/** A font card, as on the open-source dashboard: the sample text set in the font itself. */
function FontCard({ item, sample, request }: { item: LibraryItem; sample: string; request: string }) {
  const family = typeof item.extra?.family === 'string' ? item.extra.family : item.name;
  const weights = Array.isArray(item.extra?.weights) ? (item.extra.weights as number[]) : [400];
  const ready = useFont(family, item.previewUrl);
  return (
    <Card>
      <Stack gap="xs">
        <div className="cs-specimen" style={{ fontFamily: ready ? `"cs-specimen-${family}"` : 'inherit', fontWeight: weights.at(-1), opacity: ready || !item.previewUrl ? 1 : 0.35 }}>
          {sample || family}
        </div>
        <Text fw={600}>{family}</Text>
        {item.group && (
          <span className="cs-pill" data-tone="plain" style={{ alignSelf: 'flex-start' }}>
            {groupName(item.group)}
          </span>
        )}
        <div style={{ fontFamily: ready ? `"cs-specimen-${family}"` : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {weights.length > 1 &&
            [weights[0]!, Math.round((weights[0]! + weights.at(-1)!) / 200) * 100, weights.at(-1)!].map((weight) => (
              <span key={weight} style={{ fontWeight: weight, marginRight: 14, fontSize: 15 }}>
                Peso {weight}
              </span>
            ))}
          <div style={{ fontWeight: weights[0], fontSize: 13, color: 'var(--cs-muted)' }}>AaBbCcDdEeFfGg 0123456789 ?!&amp;$%</div>
        </div>
        <Text size="xs" c="dimmed">
          {weights.length > 1 ? `Pesos ${weights[0]}–${weights.at(-1)}` : `Peso ${weights[0]}`}
          {typeof item.extra?.license === 'string' ? ` · ${item.extra.license}` : ''}
        </Text>
        {(item.blurb ?? item.description) && (
          <Text size="sm" c="dimmed" lineClamp={3}>
            {item.blurb ?? item.description}
          </Text>
        )}
        <CopyRequest value={request} small />
      </Stack>
    </Card>
  );
}

/**
 * Shared pieces have no look of their own: every theme wears them. On the shared page they are drawn in the
 * pipeline's default theme (DEFAULT_THEME in the open-source timeline.js), as the stage page does when given none.
 */
const SHARED_PREVIEW_THEME = 'editorial';

/** How many items of a category match the filter: the number on its tab while something is typed. */
function MatchCount({ slug, categories, search, total }: { slug: string; categories: string[]; search: string; total: number }) {
  const items = useQueries({ queries: categories.map((category) => ({ ...itemsQuery(slug, category, search), enabled: search !== '' })) });
  // When the count cannot be had, the total is truer than a "…" that never ends.
  const count =
    search === '' || items.some((one) => one.isError)
      ? total
      : items.every((one) => one.data)
        ? items.reduce((sum, one) => sum + (one.data?.items.length ?? 0), 0)
        : undefined;
  return (
    <Text size="xs" className="cs-tab-count" fw={search !== '' && count ? 700 : undefined}>
      {count ?? '…'}
    </Text>
  );
}

/**
 * Categories shown inside another one's tab. The shared collection keeps its effects in three categories (the scripted
 * set pieces, the element effects and the edit effects), each with its own id for agents and the checker; on this page
 * they are one "Effects" tab, with the set pieces' own text and every group as a filter.
 */
const MERGED: Record<string, Record<string, string[]>> = { shared: { signature: ['element-fx', 'edit-fx'] } };
const hostOf = (slug: string, category: string) =>
  Object.entries(MERGED[slug] ?? {}).find(([, guests]) => guests.includes(category))?.[0];

function Items({ theme, previewTheme, category, search }: { theme: ThemeName; previewTheme: string; category: string; search: string }) {
  const { slug } = theme;
  const page = useLivePage();
  const [group, setGroup] = useState<string | null>(null);
  const [open, setOpen] = useState<LibraryItem | null>(null);
  const [sample, setSample] = useState('El veloz murciélago hindú');
  const items = useQuery(itemsQuery(slug, category, search));
  // The merged categories are all clips with the same storyboard snippet, so they are drawn as the host's items.
  const guests = useQueries({ queries: (MERGED[slug]?.[category] ?? []).map((guest) => itemsQuery(slug, guest, search)) });
  const all = [...(items.data?.items ?? []), ...guests.flatMap((guest) => guest.data?.items ?? [])];
  const groups = [...new Set(all.map((item) => item.group).filter((name): name is string => Boolean(name)))];
  const shown = all.filter((item) => !group || item.group === group);
  const detail = splitDescription(open?.description ?? null);

  return (
    <Stack>
      {(items.data?.category.blurb ?? items.data?.category.summary) && (
        <Text size="sm" c="dimmed" maw={900}>
          {items.data.category.blurb ?? items.data.category.summary}
        </Text>
      )}
      {all.length > 0 && (
        <div className="cs-how">
          <Text size="sm" style={{ flex: '1 1 320px' }}>
            {['font', 'sound', 'picture'].includes(kindOf(category, all[0]!)) ? 'Elige una opción, copia su pedido y pégalo en el chat de tu agente.' : 'Toca una opción para verla en grande y copiar el pedido para tu agente.'} ¿No sabes cuál elegir? Pídele una recomendación.
          </Text>
          <CopyRequest value={categoryRequest(category, theme)} label="Copiar pedido de recomendación" />
        </div>
      )}
      {category === 'fonts' && <TextInput label="Texto de muestra" maw={480} maxLength={80} value={sample} onChange={(event) => setSample(event.currentTarget.value)} />}
      <Group gap="xs">
        {groups.length > 1 &&
          ['Todos', ...groups].map((name) => {
            const on = name === 'Todos' ? group === null : group === name;
            return (
              <Button key={name} size="compact-sm" variant="default" onClick={() => setGroup(name === 'Todos' ? null : name)} aria-pressed={on}>
                {groupName(name)}
              </Button>
            );
          })}
      </Group>
      {items.isPending || guests.some((guest) => guest.isPending) ? (
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 4, xl: 6 }}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} h={140} />
          ))}
        </SimpleGrid>
      ) : items.isError || guests.some((guest) => guest.isError) ? (
        <LoadError
          title="No se pudieron cargar estos elementos"
          error={items.error ?? guests.find((guest) => guest.isError)?.error ?? new Error('Algunos de estos elementos no se cargaron.')}
          onRetry={() => {
            void items.refetch();
            for (const guest of guests) void guest.refetch();
          }}
        />
      ) : shown.length === 0 ? (
        <Text c="dimmed" size="sm">
          {search ? `Nada coincide con «${search}».` : 'Aún no hay nada en esta categoría.'}
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 4, xl: 6 }}>
          {shown.map((item) => {
            const open = () => setOpen(item);
            switch (kindOf(category, item)) {
              case 'font':
                return <FontCard key={item.id} item={item} sample={sample} request={itemRequest(category, item, theme)} />;
              case 'caption':
                return <CaptionCard key={item.id} theme={previewTheme} item={item} onOpen={open} />;
              case 'voice':
                return <VoiceCard key={item.id} item={item} />;
              case 'sound':
                return <SoundCard key={item.id} item={item} request={itemRequest(category, item, theme)} />;
              case 'picture':
                return <PictureCard key={item.id} item={item} request={itemRequest(category, item, theme)} />;
              case 'clip':
                return <ClipCard key={item.id} item={item} onOpen={open} />;
              case 'piece':
                return <PieceCard key={item.id} theme={previewTheme} item={item} onOpen={open} />;
            }
          })}
        </SimpleGrid>
      )}

      <Modal opened={open !== null} onClose={() => setOpen(null)} title={open ? displayName(open) : ''} size="xl">
        {open && (
          <Group align="flex-start" gap="lg" wrap="nowrap" style={{ flexWrap: 'wrap' }}>
            {category === 'captions' && env.previewUrl ? (
              <div style={{ width: 240, flex: 'none', aspectRatio: '9 / 16', position: 'relative', borderRadius: 12, overflow: 'hidden', background: 'var(--cs-stage)' }}>
                <iframe
                  src={page(`/embed/caption.html?theme=${encodeURIComponent(previewTheme)}&style=${encodeURIComponent(open.id)}`)}
                  title={`Estilo de subtítulo ${displayName(open)}`}
                  allow="autoplay"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                />
              </div>
            ) : (
              (open.ref || open.previewUrl) && (
                <div style={{ width: 240, flex: 'none' }}>{open.previewUrl ? <Preview url={open.previewUrl} name={displayName(open)} /> : <LivePiece theme={previewTheme} item={open} />}</div>
              )
            )}
            <Stack gap="md" style={{ flex: 1, minWidth: 260 }}>
              <Stack gap="xs">
                {open.group && (
                  <span className="cs-pill" data-tone="plain" style={{ alignSelf: 'flex-start' }}>
                    {groupName(open.group)}
                  </span>
                )}
                <Text>{copyOf(category).purpose}</Text>
                {(open.blurb ?? detail.text) && (
                  <Text size="sm" c="dimmed">
                    {open.blurb ?? detail.text}
                  </Text>
                )}
              </Stack>
              <EditableRequest key={`${category}/${open.id}`} request={itemRequest(category, open, theme)} />
              <details className="cs-tech">
                <summary>Detalles técnicos</summary>
                <Stack gap="xs" mt="xs">
                  <Text size="xs" c="dimmed">
                    No los necesitas: tu agente ya los conoce. Sirven si escribes el storyboard a mano.
                  </Text>
                  <Code block style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {snippetOf(category, open)}
                  </Code>
                  {detail.settings && (
                    <Text size="xs" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                      {detail.settings}
                    </Text>
                  )}
                </Stack>
              </details>
            </Stack>
          </Group>
        )}
      </Modal>
    </Stack>
  );
}

export function ThemeView({ slug }: { slug: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useQuery(themeQuery(slug));
  // Only a theme of the user's own needs it: built-in themes are public on the preview service.
  const link = useQuery({ ...previewLinkQuery, enabled: theme.data?.source === 'custom' });
  const asked = useSearchParams().get('category');
  const [editing, edit] = useDisclosure(false);
  const [confirming, confirm] = useDisclosure(false);

  const [search, setSearch] = useState('');
  const [debounced] = useDebouncedValue(search.trim(), 250);
  const remove = useMutation({
    mutationFn: () => unwrap(api.library.deleteTheme({ params: { slug } })),
    onSuccess: async () => {
      notifications.show({ message: 'Tema eliminado.' });
      router.replace('/library');
      queryClient.removeQueries({ queryKey: libraryKeys.theme(slug) });
      await queryClient.invalidateQueries({ queryKey: libraryKeys.themes });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  if (theme.isPending) return <Skeleton h={240} />;
  if (theme.isError) {
    return (
      <Stack align="flex-start">
        <LoadError title="No se pudo cargar este tema" error={theme.error} onRetry={() => theme.refetch()} />
        <Anchor component={Link} href="/library" size="sm">
          Volver a la biblioteca
        </Anchor>
      </Stack>
    );
  }

  const data = theme.data;
  // One tab per category, except those shown inside another's tab (MERGED): that tab takes the place of the first of
  // them and counts all their items.
  const merged = MERGED[slug] ?? {};
  const present = (id: string) => data.categories.some((candidate) => candidate.id === id);
  const tabs = data.categories.flatMap((entry) => {
    if (entry.id === 'voiceover') return []; // The voices stay available to the agent; they are not shown in the library.
    const host = hostOf(slug, entry.id) ?? (merged[entry.id] ? entry.id : undefined);
    if (!host || !present(host)) return [{ ...entry, members: [entry.id] }];
    const members = [host, ...(merged[host] ?? []).filter(present)];
    if (data.categories.find((candidate) => members.includes(candidate.id))?.id !== entry.id) return [];
    const own = data.categories.find((candidate) => candidate.id === host)!;
    const total = data.categories.filter((candidate) => members.includes(candidate.id)).reduce((sum, candidate) => sum + candidate.count, 0);
    return [{ ...own, count: total, members }];
  });
  const wanted = asked ? (hostOf(slug, asked) ?? asked) : null;
  const category = tabs.find((candidate) => candidate.id === wanted)?.id ?? tabs[0]?.id;
  const custom = data.source === 'custom';
  const name: ThemeName = { slug: data.slug, name: data.titleEs ?? data.title };

  return (
    <Stack gap="lg">
      <Anchor component={Link} href="/library" size="sm">
        ← Biblioteca
      </Anchor>
      <Group justify="space-between" align="flex-start">
        <Stack gap="xs" maw={900} style={{ flex: 1, minWidth: 0 }}>
          <Group gap="sm">
            <Title order={1}>{data.titleEs ?? data.title}</Title>
            <Code>{data.slug}</Code>
            {custom && (
              <span className="cs-pill" data-tone="todo">
                Tuyo
              </span>
            )}
            {data.extends && (
              <Text size="sm" c="dimmed">
                basado en{' '}
                <Anchor component={Link} href={themeHref(data.extends)}>
                  {data.extends}
                </Anchor>
              </Text>
            )}
          </Group>
          <Swatches colors={data.manifest.colors ?? {}} size={24} max={24} />
          {(data.blurb ?? data.summary) && (
            <Spoiler maxHeight={66} showLabel="Ver más" hideLabel="Ver menos">
              <Text c="dimmed">{data.blurb ?? data.summary}</Text>
            </Spoiler>
          )}
          {slug !== 'shared' && <CopyRequest value={themeRequest(name)} label={data.kind === 'kit' ? 'Copiar pedido para usar este kit' : 'Copiar pedido para usar este tema'} />}
        </Stack>
        {custom && (
          <Group gap="xs">
            <Button variant="default" onClick={edit.open}>
              Editar
            </Button>
            <Button variant="default" c="red" onClick={confirm.open}>
              Eliminar
            </Button>
          </Group>
        )}
      </Group>

      {custom && <ThemeFiles slug={slug} />}

      {category ? (
        <>
        {/* One filter for the whole theme, as on the open-source dashboard: every tab shows how many of its items match. */}
        <TextInput placeholder="Filtrar todo en este tema…" aria-label="Filtrar todas las categorías" maw={360} mb="sm" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        <Tabs
          value={category}
          onChange={(value) => value && router.replace(`${themeHref(slug)}?category=${encodeURIComponent(value)}`, { scroll: false })}
          keepMounted={false}
        >
          <Tabs.List mb="md">
            {tabs.map((entry) => (
              <Tabs.Tab key={entry.id} value={entry.id} rightSection={<MatchCount slug={slug} categories={entry.members} search={debounced} total={entry.count} />}>
                {entry.titleEs ?? entry.title}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {tabs.map((entry) => (
            <Tabs.Panel key={entry.id} value={entry.id}>
              {custom && link.isPending ? (
                <Skeleton h={220} radius="md" />
              ) : (
                // A theme of your own is drawn as itself (its colours, fonts and pieces) once the preview service knows
                // who is looking; if that link cannot be had, as its parent, which at least shows the shared pieces.
                <PreviewStart.Provider value={custom ? (link.data?.url ?? null) : null}>
                  <Items theme={name} previewTheme={custom ? (link.data ? slug : (data.extends ?? slug)) : slug === 'shared' ? SHARED_PREVIEW_THEME : slug} category={entry.id} search={debounced} />
                </PreviewStart.Provider>
              )}
            </Tabs.Panel>
          ))}
        </Tabs>
        </>
      ) : (
        <Text c="dimmed">Este tema no tiene elementos.</Text>
      )}

      {custom && <ThemeFormModal opened={editing} onClose={edit.close} editing={data} />}
      <Modal opened={confirming} onClose={confirm.close} title={`¿Eliminar ${data.title}?`}>
        <Stack>
          <Text size="sm">Los storyboards que usan este tema dejarán de renderizarse hasta que indiquen otro. Esto no se puede deshacer.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={confirm.close}>
              Conservarlo
            </Button>
            <Button color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate()}>
              Eliminar tema
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
