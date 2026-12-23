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
            {theme.titleEs ?? theme.title}
          </Text>
          {theme.source === 'custom' && (
            <span className="cs-pill" data-tone="todo" style={{ flexShrink: 0 }}>
              Tuyo
            </span>
          )}
        </Group>
        <Swatches colors={theme.colors} />
        <Text size="sm" c="dimmed" lineClamp={3} style={{ flex: 1 }}>
          {theme.blurb ?? theme.summary ?? 'Sin descripción.'}
        </Text>
        <Text size="xs" c="dimmed">
          {total} elementos{theme.extends ? ` · basado en ${theme.extends}` : ''}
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
    return <LoadError title="No se pudo cargar la biblioteca" error={themes.error} onRetry={() => themes.refetch()} />;
  }

  const of = (filter: (theme: ThemeSummary) => boolean) => themes.data.filter(filter);
  const own = of((theme) => theme.source === 'custom');
  const builtin = of((theme) => theme.source === 'builtin' && theme.kind === 'theme');

  return (
    <Stack gap="xl">
      <Group justify="space-between">
        <Title order={1}><span className="cs-hl">Biblioteca</span></Title>
        <Button onClick={open}>Nuevo tema</Button>
      </Group>

      {own.length === 0 ? (
        <Card>
          <Text fw={600}>Crea un tema propio</Text>
          <Text size="sm" c="dimmed">
            Parte de un tema incluido y ponle tus propios colores y fuentes. Conserva todas las piezas y efectos. Pulsa «Nuevo tema» para empezar.
          </Text>
        </Card>
      ) : (
        <Section title="Tus temas" hint="Temas incluidos con tus colores y fuentes." themes={own} />
      )}

      <Section title="Temas" hint="Estilos completos: capas, textos, efectos, transiciones, fuentes y subtítulos." themes={builtin} />
      <Section title="Kits de interfaz" hint="Interfaces de apps para mostrar en pantalla, útiles en cualquier tema." themes={of((theme) => theme.kind === 'kit')} />
      <Section title="Compartido" hint="Piezas, efectos, sonidos y voces que puede usar cualquier tema." themes={of((theme) => theme.kind === 'shared')} />

      <ThemeFormModal opened={creating} onClose={close} bases={builtin} />
    </Stack>
  );
}
