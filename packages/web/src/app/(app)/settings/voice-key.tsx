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
    notifications.show({ color: 'red', message: error instanceof ApiError && error.code === 'secrets_unavailable' ? 'This service is not set up to store your own keys.' : error.message });
  const save = useMutation({
    mutationFn: () => unwrap(api.secrets.setElevenLabs({ body: { value: value.trim() } })),
    onSuccess: (next) => done(next, 'Key saved.'),
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.secrets.removeElevenLabs()),
    onSuccess: (next) => {
      setAsking(false);
      done(next, 'Key removed.');
    },
    onError: fail,
  });

  if (secrets.isPending) return <Skeleton h={120} />;
  if (secrets.isError)
    return (
      <Card>
        <Group gap="sm">
          <Text size="sm" c="red">
            Your voice key setting could not be loaded.
          </Text>
          <Button size="compact-sm" variant="default" onClick={() => void secrets.refetch()}>
            Try again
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
            <Text fw={700}>ElevenLabs voice</Text>
            <Text size="sm" c="dimmed">
              Optional. The built-in voice is free. To narrate with ElevenLabs, add your own key; it is billed to your ElevenLabs account.
            </Text>
          </div>
          {stored && (
            <Group gap="sm">
              <span className="cs-pill" data-tone="ok">
                Key saved
              </span>
              <Text size="sm" c="dimmed">
                ends in {stored.hint}
              </Text>
              {asking ? (
                <Group gap={4} wrap="nowrap">
                  <Button size="compact-sm" color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate()}>
                    Remove
                  </Button>
                  <Button size="compact-sm" variant="default" onClick={() => setAsking(false)}>
                    Keep
                  </Button>
                </Group>
              ) : (
                <Button size="compact-sm" variant="default" c="red" onClick={() => setAsking(true)}>
                  Remove
                </Button>
              )}
            </Group>
          )}
          <Group align="flex-end">
            <PasswordInput
              label={stored ? 'Replace it with' : 'Your ElevenLabs key'}
              autoComplete="off"
              value={value}
              onChange={(event) => setValue(event.currentTarget.value)}
              style={{ flex: 1 }}
            />
            <Button type="submit" variant="default" loading={save.isPending} disabled={value.trim().length < 8}>
              Save key
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
