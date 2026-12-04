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
  ['music.gain', 'Music level', -15, 'Against the voice', -40, 0],
  ['music.duck', 'Music dip under speech', 6, 'How far it drops', 0, 20],
  ['music.max', 'Music at its loudest', -10, 'A ceiling', -40, 0],
  ['effects.gain', 'Sound effects level', -14, 'Against the voice', -40, 0],
  ['effects.offset', 'Effects lift', 6, 'Added to each effect', -12, 12],
  ['effects.duck', 'Effects dip under speech', 4, 'How far they drop', 0, 20],
  ['effects.max', 'Effects at their loudest', -4, 'A ceiling', -40, 0],
  ['truePeak', 'Peak limit', -1.5, 'True peak limit, in decibels', -6, 0],
];

type Obj = Record<string, any>;

const settingsQuery = queryOptions({ queryKey: ['settings'], queryFn: () => unwrap(api.settings.get()) });

const ME = [
  ['name', 'Name', 'Alex Rivera'],
  ['handle', 'Handle', 'alexmakes'],
  ['role', 'Role', 'Founder · Example Co'],
  ['brand', 'Brand', 'Example Co'],
  ['keyword', 'Comment keyword', 'GUIDE'],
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
      notifications.show({ message: 'Saved. New videos will use these.' });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  if (settings.isPending) return <Skeleton h={220} />;
  if (settings.isError) return <LoadError title="Could not load your settings" error={settings.error} onRetry={() => settings.refetch()} />;

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }
  return (
    <Card>
      <form onSubmit={submit}>
        <Stack gap="sm">
          <div>
            <Text fw={700}>You, on screen</Text>
            <Text size="sm" c="dimmed">
              Pieces that show a name, a handle or a call to action use these.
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
            Sound and captions
          </Text>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <NumberInput label="Voice loudness" description="-14 suits most apps (LUFS)" min={-30} max={-5} value={lufs} onChange={setLufs} />
            <NumberInput label="Lowest caption line" description="Pixels from the top, of 1920" min={800} max={1700} step={10} value={bottom} onChange={setBottom} />
            <Select
              label="Voice"
              description="For videos from a script"
              allowDeselect={false}
              value={provider}
              onChange={(value) => value && setProvider(value)}
              data={[
                { value: 'kokoro', label: 'Built-in voice' },
                { value: 'recorded', label: 'My own recording' },
                { value: 'elevenlabs', label: 'ElevenLabs (your own key)' },
              ]}
            />
          </SimpleGrid>
          <details>
            <Text component="summary" fw={700} style={{ cursor: 'pointer' }}>
              Advanced sound
            </Text>
            <Text size="sm" c="dimmed" mt={4} mb="sm">
              The mix: how loud music and sound effects sit against your voice, in decibels. The defaults suit most videos.
            </Text>
            <SimpleGrid cols={{ base: 2, sm: 4 }}>
              {MIX.map(([key, label, , hint, min, max]) => (
                <NumberInput key={key} label={label} description={hint} min={min} max={max} step={0.5} value={mix[key] ?? ''} onChange={(value) => setMix((current) => ({ ...current, [key]: value }))} />
              ))}
            </SimpleGrid>
          </details>
          <Group>
            <Button type="submit" variant="default" loading={save.isPending}>
              Save settings
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
