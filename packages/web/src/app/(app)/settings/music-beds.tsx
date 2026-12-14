'use client';

import type { MusicBed } from '@contentskills/api-schema';
import { Button, Card, Code, FileButton, Group, NumberInput, Skeleton, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, unwrap } from '@/lib/api';

const bedsQuery = queryOptions({ queryKey: ['music'], queryFn: async () => (await unwrap(api.music.list())).beds });

const slugOf = (fileName: string) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'pista';

/** How long an audio file is, read by the browser. */
const lengthOf = (file: File) =>
  new Promise<number | undefined>((done) => {
    const audio = new Audio();
    const url = URL.createObjectURL(file);
    const finish = (value?: number) => {
      URL.revokeObjectURL(url);
      done(value);
    };
    audio.addEventListener('loadedmetadata', () => finish(Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration * 10) / 10 : undefined));
    audio.addEventListener('error', () => finish());
    audio.src = url;
  });

/** The user's own music beds. None ship with the library: the open-source repo asks you to add your own, and so does this. */
export function MusicBeds() {
  const queryClient = useQueryClient();
  const beds = useQuery(bedsQuery);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [beatAt, setBeatAt] = useState<number | string>('');
  const [asking, setAsking] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: bedsQuery.queryKey });

  const add = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Primero elige un archivo.');
      const extension = (file.name.split('.').pop() ?? '').toLowerCase();
      if (!['mp3', 'wav', 'm4a'].includes(extension)) throw new Error('Una música de fondo es un archivo .mp3, .wav o .m4a.');
      if (file.size > 40 * 1024 * 1024) throw new Error('Ese archivo pesa demasiado: una música de fondo puede tener hasta 40 MB.');
      const slug = slugOf(file.name);
      const seconds = await lengthOf(file);
      const { bed, upload } = await unwrap(
        api.music.add({ body: { slug, name: name.trim() || file.name.replace(/\.[^.]+$/, ''), fileName: `${slug}.${extension}`, ...(typeof beatAt === 'number' ? { beatAt } : {}), ...(seconds ? { seconds } : {}) } }),
      );
      const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file });
      if (!sent.ok) {
        await api.music.remove({ params: { id: bed.id } });
        throw new Error('No se pudo subir el archivo. Inténtalo de nuevo.');
      }
      return unwrap(api.music.complete({ params: { id: bed.id } }));
    },
    onSuccess: (bed) => {
      notifications.show({ message: `Agregada. Tu agente ya puede usar «${bed.slug}».` });
      setFile(null);
      setName('');
      setBeatAt('');
      void refresh();
    },
    onError: (error) => {
      notifications.show({ color: 'red', message: error.message });
      void refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (bed: MusicBed) => unwrap(api.music.remove({ params: { id: bed.id } })),
    onSuccess: () => void refresh(),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  return (
    <Card>
      <Stack gap="sm">
        <div>
          <Text fw={700}>Música</Text>
          <Text size="sm" c="dimmed">
            Música de fondo para tus videos. No se incluye ninguna: agrega pistas que tengas derecho a usar y pídele a tu agente que ponga una bajo la voz.
          </Text>
        </div>
        {beds.isPending && <Skeleton h={48} />}
        {beds.isError && (
          <Group gap="sm">
            <Text size="sm" c="red">
              No se pudo cargar tu música.
            </Text>
            <Button size="compact-sm" variant="default" onClick={() => void beds.refetch()}>
              Reintentar
            </Button>
          </Group>
        )}
        {beds.data?.length === 0 && (
          <Text size="sm" c="dimmed">
            Aún no tienes música. Elige un archivo abajo para agregar tu primera pista.
          </Text>
        )}
        {beds.data?.map((bed) => (
          <Group key={bed.id} justify="space-between" wrap="nowrap" align="center" gap="sm">
            <div style={{ minWidth: 0, flex: 1 }}>
              <Group gap={8}>
                <Text fw={600} size="sm">
                  {bed.name}
                </Text>
                <Code>{bed.slug}</Code>
                {bed.status === 'pending' && (
                  <span className="cs-pill" data-tone="wait">
                    Sin subir
                  </span>
                )}
              </Group>
              <Text size="xs" c="dimmed">
                {[bed.seconds && `${Math.floor(bed.seconds / 60)}:${String(Math.floor(bed.seconds % 60)).padStart(2, '0')}`, bed.beatAt !== null && `pulso en ${bed.beatAt} s`, bed.mood].filter(Boolean).join(' · ')}
              </Text>
              {bed.url && <audio src={bed.url} controls preload="none" aria-label={`${bed.name}`} style={{ width: '100%', marginTop: 6, height: 36 }} />}
            </div>
            {asking === bed.id ? (
              <Group gap={4} wrap="nowrap">
                <Button size="compact-sm" color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate(bed)}>
                  Eliminarla
                </Button>
                <Button size="compact-sm" variant="default" onClick={() => setAsking(null)}>
                  Conservar
                </Button>
              </Group>
            ) : (
              <Button size="compact-sm" variant="default" onClick={() => setAsking(bed.id)}>
                Eliminar
              </Button>
            )}
          </Group>
        ))}
        <Group align="flex-end" gap="sm">
          <FileButton onChange={setFile} accept="audio/mpeg,audio/wav,audio/mp4,.mp3,.wav,.m4a">
            {(props) => (
              <Button variant="default" {...props}>
                {file ? file.name : 'Elegir una pista'}
              </Button>
            )}
          </FileButton>
          {file && (
            <>
              <TextInput label="Nombre" placeholder={file.name.replace(/\.[^.]+$/, '')} maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} />
              <NumberInput label="Pulso principal en (segundos)" description="Opcional: dónde arranca la pista" min={0} max={3600} w={210} value={beatAt} onChange={setBeatAt} />
              <Button variant="default" loading={add.isPending} onClick={() => add.mutate()}>
                Agregar música
              </Button>
            </>
          )}
        </Group>
      </Stack>
    </Card>
  );
}
