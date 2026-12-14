'use client';

import { Button, Card, Group, PasswordInput, Skeleton, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, ApiError, unwrap } from '@/lib/api';

const secretsQuery = queryOptions({ queryKey: ['secrets'], queryFn: () => unwrap(api.secrets.get()) });

/** The user's own ElevenLabs key, for the paid voice. Stored sealed; only its last four characters are ever shown. */
export function VoiceKey() {
  const queryClient = useQueryClient();
  const secrets = useQuery(secretsQuery);
  const [value, setValue] = useState('');
  // Removing the key cannot be taken back: ask once, in place.
  const [asking, setAsking] = useState(false);
  const done = (next: { elevenlabs: { hint: string } | null }, message: string) => {
    queryClient.setQueryData(secretsQuery.queryKey, next);
    notifications.show({ message });
    setValue('');
  };
  const fail = (error: Error) =>
    notifications.show({ color: 'red', message: error instanceof ApiError && error.code === 'secrets_unavailable' ? 'Este servicio no está configurado para guardar tus propias claves.' : error.message });
  const save = useMutation({
    mutationFn: () => unwrap(api.secrets.setElevenLabs({ body: { value: value.trim() } })),
    onSuccess: (next) => done(next, 'Clave guardada.'),
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.secrets.removeElevenLabs()),
    onSuccess: (next) => {
      setAsking(false);
      done(next, 'Clave eliminada.');
    },
    onError: fail,
  });

  if (secrets.isPending) return <Skeleton h={120} />;
  if (secrets.isError)
    return (
      <Card>
        <Group gap="sm">
          <Text size="sm" c="red">
            No se pudo cargar la clave de tu voz.
          </Text>
          <Button size="compact-sm" variant="default" onClick={() => void secrets.refetch()}>
            Reintentar
          </Button>
        </Group>
      </Card>
    );
  const stored = secrets.data.elevenlabs;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim().length >= 8) save.mutate();
  }
  return (
    <Card>
      <form onSubmit={submit}>
        <Stack gap="sm">
          <div>
            <Text fw={700}>Voz de ElevenLabs</Text>
            <Text size="sm" c="dimmed">
              Opcional. La voz incluida es gratis. Para narrar con ElevenLabs, agrega tu propia clave; se cobra a tu cuenta de ElevenLabs.
            </Text>
          </div>
          {stored && (
            <Group gap="sm">
              <span className="cs-pill" data-tone="ok">
                Clave guardada
              </span>
              <Text size="sm" c="dimmed">
                termina en {stored.hint}
              </Text>
              {asking ? (
                <Group gap={4} wrap="nowrap">
                  <Button size="compact-sm" color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate()}>
                    Eliminar
                  </Button>
                  <Button size="compact-sm" variant="default" onClick={() => setAsking(false)}>
                    Conservar
                  </Button>
                </Group>
              ) : (
                <Button size="compact-sm" variant="default" c="red" onClick={() => setAsking(true)}>
                  Eliminar
                </Button>
              )}
            </Group>
          )}
          <Group align="flex-end">
            <PasswordInput
              label={stored ? 'Reemplazarla por' : 'Tu clave de ElevenLabs'}
              autoComplete="off"
              value={value}
              onChange={(event) => setValue(event.currentTarget.value)}
              style={{ flex: 1 }}
            />
            <Button type="submit" variant="default" loading={save.isPending} disabled={value.trim().length < 8}>
              Guardar clave
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
