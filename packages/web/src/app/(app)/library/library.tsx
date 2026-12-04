'use client';

import type { ThemeSummary } from '@contentskills/api-schema';
import { Button, Card, Group, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { LoadError } from '@/components/query-state';
import { Swatches } from '@/components/swatches';
import { themeHref, themesQuery } from '@/lib/queries/library';
import { ThemeFormModal } from './theme-form';

function ThemeCard({ theme }: { theme: ThemeSummary }) {
  const total = theme.categories.reduce((sum, category) => sum + category.count, 0);
  return (
    <Card component={Link} href={themeHref(theme.slug)} h="100%" p={0} style={{ overflow: 'hidden' }}>
      {theme.previewUrl && /\.(mp4|webm)$/i.test(theme.previewUrl.split('?')[0]!) ? (
        // Plays while the pointer is on the card.
        <video src={`${theme.previewUrl}#t=0.5`} muted loop playsInline preload="metadata" className="cs-cover" onMouseEnter={(event) => void event.currentTarget.play().catch(() => undefined)} onMouseLeave={(event) => event.currentTarget.pause()} />
      ) : theme.previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={theme.previewUrl} alt="" loading="lazy" className="cs-cover" />
      ) : (
        // No picture of its own (a kit of app screens): its palette stands in.
        <div className="cs-cover" style={{ background: Object.values(theme.colors).length > 1 ? `linear-gradient(135deg, ${Object.values(theme.colors).slice(0, 4).join(', ')})` : 'var(--cs-media)' }} />
      )}
      <Stack gap="xs" p="md" style={{ flex: 1 }}>
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Text fw={600} truncate>
            {theme.title}
          </Text>
          {theme.source === 'custom' && (
            <span className="cs-pill" data-tone="todo" style={{ flexShrink: 0 }}>
              Yours
            </span>
          )}
        </Group>
        <Swatches colors={theme.colors} />
        <Text size="sm" c="dimmed" lineClamp={3} style={{ flex: 1 }}>
          {theme.summary ?? 'No description.'}
        </Text>
        <Text size="xs" c="dimmed">
          {total} items{theme.extends ? ` · based on ${theme.extends}` : ''}
        </Text>
      </Stack>
    </Card>
  );
}

function Section({ title, hint, themes }: { title: string; hint: string; themes: ThemeSummary[] }) {
  if (themes.length === 0) return null;
  return (
    <Stack gap="sm">
      <div>
        <Title order={4}>{title}</Title>
        <Text size="sm" c="dimmed">
          {hint}
        </Text>
      </div>
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 4, xl: 6 }}>
        {themes.map((theme) => (
          <ThemeCard key={theme.slug} theme={theme} />
        ))}
      </SimpleGrid>
    </Stack>
  );
}

export function Library() {
  const themes = useQuery(themesQuery);
  const [creating, { open, close }] = useDisclosure(false);

  if (themes.isPending) {
    return (
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 4, xl: 6 }}>
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} style={{ aspectRatio: '9 / 19' }} />
        ))}
      </SimpleGrid>
    );
  }
  if (themes.isError) {
    return <LoadError title="Could not load the library" error={themes.error} onRetry={() => themes.refetch()} />;
  }

  const of = (filter: (theme: ThemeSummary) => boolean) => themes.data.filter(filter);
  const own = of((theme) => theme.source === 'custom');
  const builtin = of((theme) => theme.source === 'builtin' && theme.kind === 'theme');

  return (
    <Stack gap="xl">
      <Group justify="space-between">
        <Title order={1}>Library</Title>
        <Button onClick={open}>New theme</Button>
      </Group>

      {own.length === 0 ? (
        <Card>
          <Text fw={600}>Make a theme of your own</Text>
          <Text size="sm" c="dimmed">
            Start from a built-in theme and set your own colours and fonts. It keeps every piece and effect. Press “New theme” to begin.
          </Text>
        </Card>
      ) : (
        <Section title="Your themes" hint="Built-in themes with your colours and fonts." themes={own} />
      )}

      <Section title="Themes" hint="Complete looks: overlays, text, effects, transitions, fonts and captions." themes={builtin} />
      <Section title="UI kits" hint="App interfaces to show on screen, usable in any theme." themes={of((theme) => theme.kind === 'kit')} />
      <Section title="Shared" hint="Pieces, effects, sounds and voices every theme can use." themes={of((theme) => theme.kind === 'shared')} />

      <ThemeFormModal opened={creating} onClose={close} bases={builtin} />
    </Stack>
  );
}
