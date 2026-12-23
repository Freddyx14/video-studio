'use client';

import { Alert, Anchor, Card, Group, Modal, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadError } from '@/components/query-state';
import { env } from '@/lib/env';

interface Item {
  title: string;
  src: string;
  description?: string;
  theme?: string;
  seconds?: number;
}
interface Section {
  id: string;
  title: string;
  summary?: string;
  /** What its videos were made with, shown beside the title. */
  made?: string;
  items: Item[];
}

const isVideo = (src: string) => /\.(mp4|webm|mov)$/i.test(src);

/** The open-source gallery: what the library can make, as finished reels and showcase sheets. */
export function Gallery() {
  const base = env.previewUrl;
  const gallery = useQuery({
    queryKey: ['gallery'],
    enabled: Boolean(base),
    queryFn: async () => {
      const response = await fetch(`${base}/gallery/index.json`);
      if (!response.ok) throw new Error('No se pudo cargar la galería.');
      return ((await response.json()) as { sections?: Section[] }).sections ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
  const [open, setOpen] = useState<Item | null>(null);

  return (
    <Stack gap="xl">
      <div>
        <Title order={1}><span className="cs-hl">Galería</span></Title>
        <Text c="dimmed">Lo que puede hacer la biblioteca. Pídele a tu agente un video con cualquiera de estos estilos.</Text>
      </div>
      {!base ? (
        <Alert color="blue" title="La galería no está configurada aquí">
          Lo ofrece el servicio de vista previa, que esta instalación no ejecuta.
        </Alert>
      ) : gallery.isPending ? (
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} style={{ aspectRatio: '9 / 16' }} />
          ))}
        </SimpleGrid>
      ) : gallery.isError ? (
        <LoadError title="No se pudo cargar la galería" error={gallery.error} onRetry={() => gallery.refetch()} />
      ) : (
        <>
        <Group gap="md" wrap="wrap">
          <Text size="sm" c="dimmed">
            {gallery.data.reduce((sum, section) => sum + section.items.filter((item) => isVideo(item.src)).length, 0)} videos terminados en {gallery.data.length} secciones.
          </Text>
          {gallery.data.map((section) => (
            <Anchor key={section.id} href={`#${section.id}`} size="sm">
              {section.title}
            </Anchor>
          ))}
        </Group>
        {gallery.data.map((section) => (
          <Stack key={section.id} id={section.id} gap="sm" style={{ scrollMarginTop: 24 }}>
            <div>
              <Group gap="sm" align="baseline">
                <Title order={3}>{section.title}</Title>
                {section.made && (
                  <span className="cs-pill" data-tone="plain">
                    Hecho con {section.made}
                  </span>
                )}
              </Group>
              {section.summary && (
                <Text size="sm" c="dimmed" maw={820}>
                  {section.summary}
                </Text>
              )}
            </div>
            <SimpleGrid cols={section.items.some((item) => !isVideo(item.src)) ? { base: 1, sm: 2 } : { base: 2, sm: 3, lg: 5 }}>
              {section.items.map((item) => (
                <Card key={item.src} component="button" type="button" p={0} onClick={() => setOpen(item)} style={{ cursor: 'pointer', textAlign: 'left', overflow: 'hidden' }}>
                  {isVideo(item.src) ? (
                    // Plays while the pointer is on it, as on the open-source gallery; a click opens it with sound.
                    <video
                      src={`${base}/gallery/${item.src}#t=0.5`}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onMouseEnter={(event) => void event.currentTarget.play().catch(() => undefined)}
                      onMouseLeave={(event) => event.currentTarget.pause()}
                      style={{ width: '100%', aspectRatio: '9 / 16', objectFit: 'cover', background: 'var(--cs-media)', display: 'block' }} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${base}/gallery/${item.src}`} alt={item.title} style={{ width: '100%', minHeight: 160, objectFit: 'cover', display: 'block', background: 'var(--cs-media)' }} />
                  )}
                  <Stack gap={2} p="sm">
                    <Text fw={600} size="sm" lineClamp={1}>
                      {item.title}
                    </Text>
                    {item.description && (
                      <Text size="xs" c="dimmed" lineClamp={2}>
                        {item.description}
                      </Text>
                    )}
                    {typeof item.seconds === 'number' && (
                      <Text size="xs" className="cs-count">
                        {item.seconds} s
                      </Text>
                    )}
                  </Stack>
                </Card>
              ))}
            </SimpleGrid>
          </Stack>
        ))}
        </>
      )}

      <Modal opened={open !== null} onClose={() => setOpen(null)} title={open?.title} size={open && isVideo(open.src) ? 'md' : '90%'}>
        {open &&
          (isVideo(open.src) ? (
            <video src={`${base}/gallery/${open.src}`} controls autoPlay playsInline style={{ width: '100%', borderRadius: 12, background: 'var(--cs-stage)' }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${base}/gallery/${open.src}`} alt={open.title} style={{ width: '100%', borderRadius: 12 }} />
          ))}
        {open?.description && (
          <Text size="sm" c="dimmed" mt="sm">
            {open.description}
          </Text>
        )}
      </Modal>
    </Stack>
  );
}
