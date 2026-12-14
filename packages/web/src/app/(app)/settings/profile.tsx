'use client';

import { Button, Card, Group, NumberInput, Select, SimpleGrid, Skeleton, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { LoadError } from '@/components/query-state';
import { api, unwrap } from '@/lib/api';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** The mix settings (audio.* in the pipeline's settings): key, label, default, hint, range. */
const MIX: [string, string, number, string, number, number][] = [
  ['music.gain', 'Volumen de la música', -15, 'Frente a la voz', -40, 0],
  ['music.duck', 'Bajada de la música al hablar', 6, 'Cuánto baja', 0, 20],
  ['music.max', 'Música al máximo', -10, 'Un tope', -40, 0],
  ['effects.gain', 'Volumen de los efectos de sonido', -14, 'Frente a la voz', -40, 0],
  ['effects.offset', 'Subida de los efectos', 6, 'Se suma a cada efecto', -12, 12],
  ['effects.duck', 'Bajada de los efectos al hablar', 4, 'Cuánto bajan', 0, 20],
  ['effects.max', 'Efectos al máximo', -4, 'Un tope', -40, 0],
  ['truePeak', 'Límite de picos', -1.5, 'Límite de pico real, en decibelios', -6, 0],
];

type Obj = Record<string, any>;

const settingsQuery = queryOptions({ queryKey: ['settings'], queryFn: () => unwrap(api.settings.get()) });

const ME = [
  ['name', 'Nombre', 'Alex Rivera'],
  ['handle', 'Usuario', 'alexmakes'],
  ['role', 'Cargo', 'Fundador · Mi Empresa'],
  ['brand', 'Marca', 'Mi Empresa'],
  ['keyword', 'Palabra clave para comentar', 'GUIA'],
] as const;

/** Who the user is on screen, and how their videos sound: the open-source `settings/user.json`. */
export function Profile() {
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const [me, setMe] = useState<Record<string, string>>({});
  const [lufs, setLufs] = useState<number | string>(-14);
  const [bottom, setBottom] = useState<number | string>(1650);
  const [provider, setProvider] = useState<string>('kokoro');
  // The mix: how loud music and sound effects sit against the voice. Kept as text boxes of numbers, keyed like the settings.
  const [mix, setMix] = useState<Record<string, number | string>>({});

  useEffect(() => {
    const merged = settings.data?.merged as Obj | undefined;
    if (!merged) return;
    setMe(Object.fromEntries(ME.map(([key]) => [key, String((settings.data?.own as Obj).me?.[key] ?? '')])));
    setLufs(merged.audio?.voiceLufs ?? -14);
    setBottom(merged.captions?.bottom ?? 1650);
    setProvider(merged.voice?.provider ?? 'kokoro');
    setMix(Object.fromEntries(MIX.map(([key, , fallback]) => [key, Number(key.split('.').reduce((at: Obj | undefined, part) => at?.[part], merged.audio) ?? fallback)])));
  }, [settings.data]);

  const save = useMutation({
    mutationFn: () => {
      // Keep what this form does not show, and store only what differs from an empty value.
      const own: Obj = structuredClone(settings.data?.own ?? {});
      const mine = Object.fromEntries(Object.entries(me).filter(([, value]) => value.trim() !== '').map(([key, value]) => [key, value.trim()]));
      if (Object.keys(mine).length > 0) own.me = { ...(own.me?.avatar ? { avatar: own.me.avatar } : {}), ...mine };
      else delete own.me;
      own.audio = { ...own.audio, voiceLufs: Number(lufs) };
      for (const [key] of MIX) {
        const value = Number(mix[key]);
        if (!Number.isFinite(value)) continue;
        const [group, name] = key.split('.');
        if (name) own.audio[group!] = { ...own.audio[group!], [name]: value };
        else own.audio[group!] = value;
      }
      own.captions = { ...own.captions, bottom: Number(bottom) };
      own.voice = { ...own.voice, provider };
      return unwrap(api.settings.update({ body: { own } }));
    },
    onSuccess: (next) => {
      queryClient.setQueryData(settingsQuery.queryKey, next);
      notifications.show({ message: 'Guardado. Los videos nuevos usarán estos ajustes.' });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  if (settings.isPending) return <Skeleton h={220} />;
  if (settings.isError) return <LoadError title="No se pudieron cargar tus ajustes" error={settings.error} onRetry={() => settings.refetch()} />;

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }
  return (
    <Card>
      <form onSubmit={submit}>
        <Stack gap="sm">
          <div>
            <Text fw={700}>Tú, en pantalla</Text>
            <Text size="sm" c="dimmed">
              Las piezas que muestran un nombre, un usuario o una llamada a la acción usan estos datos.
            </Text>
          </div>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {ME.map(([key, label, placeholder]) => (
              <TextInput
                key={key}
                label={label}
                placeholder={placeholder}
                maxLength={200}
                value={me[key] ?? ''}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setMe((current) => ({ ...current, [key]: value }));
                }}
              />
            ))}
          </SimpleGrid>
          <Text fw={700} mt="xs">
            Sonido y subtítulos
          </Text>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <NumberInput label="Volumen de la voz" description="-14 sirve para la mayoría de las apps (LUFS)" min={-30} max={-5} value={lufs} onChange={setLufs} />
            <NumberInput label="Línea más baja del subtítulo" description="Píxeles desde arriba, de 1920" min={800} max={1700} step={10} value={bottom} onChange={setBottom} />
            <Select
              label="Voz"
              description="Para videos hechos desde un guion"
              allowDeselect={false}
              value={provider}
              onChange={(value) => value && setProvider(value)}
              data={[
                { value: 'kokoro', label: 'Voz incluida' },
                { value: 'recorded', label: 'Mi propia grabación' },
                { value: 'elevenlabs', label: 'ElevenLabs (con tu propia clave)' },
              ]}
            />
          </SimpleGrid>
          <details>
            <Text component="summary" fw={700} style={{ cursor: 'pointer' }}>
              Sonido avanzado
            </Text>
            <Text size="sm" c="dimmed" mt={4} mb="sm">
              La mezcla: qué tan fuertes suenan la música y los efectos frente a tu voz, en decibelios. Los valores por defecto sirven para la mayoría de los videos.
            </Text>
            <SimpleGrid cols={{ base: 2, sm: 4 }}>
              {MIX.map(([key, label, , hint, min, max]) => (
                <NumberInput key={key} label={label} description={hint} min={min} max={max} step={0.5} value={mix[key] ?? ''} onChange={(value) => setMix((current) => ({ ...current, [key]: value }))} />
              ))}
            </SimpleGrid>
          </details>
          <Group>
            <Button type="submit" variant="default" loading={save.isPending}>
              Guardar ajustes
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
