'use client';

import { when } from '@/lib/clock';
import { Alert, Button, Card, Code, CopyButton, Group, Skeleton, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { LoadError } from '@/components/query-state';
import { api, unwrap } from '@/lib/api';
import { meQuery } from '@/lib/queries/me';
import { Profile } from './profile';
import { MusicBeds } from './music-beds';
import { VoiceKey } from './voice-key';
import { env } from '@/lib/env';

const keysQuery = queryOptions({
  queryKey: ['api-keys'],
  queryFn: async () => (await unwrap(api.apiKeys.list())).keys,
});

function Copy({ value, label = 'Copy' }: { value: string; label?: string }) {
  return (
    <CopyButton value={value}>
      {({ copied, copy }) => (
        <Button size="compact-sm" variant="default" onClick={copy}>
          {copied ? 'Copied' : label}
        </Button>
      )}
    </CopyButton>
  );
}

function Account() {
  const queryClient = useQueryClient();
  const me = useQuery(meQuery);
  const [name, setName] = useState('');
  useEffect(() => {
    if (me.data) setName(me.data.displayName ?? '');
  }, [me.data]);
  const save = useMutation({
    mutationFn: (displayName: string | null) => unwrap(api.me.update({ body: { displayName } })),
    onSuccess: (user) => {
      queryClient.setQueryData(meQuery.queryKey, user);
      notifications.show({ message: 'Saved.' });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  if (me.isPending) return <Skeleton h={120} />;
  if (me.isError) return <LoadError title="Could not load your account" error={me.error} onRetry={() => me.refetch()} />;
  const trimmed = name.trim();
  return (
    <Card>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(trimmed === '' ? null : trimmed);
        }}
      >
        <Stack gap="sm">
          <div>
            <Text fw={700}>Your account</Text>
            <Text size="sm" c="dimmed">
              {me.data.email ?? 'No email on this account'}
            </Text>
          </div>
          <Group align="flex-end">
            <TextInput label="Display name" maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} style={{ flex: 1 }} />
            <Button type="submit" variant="default" loading={save.isPending} disabled={trimmed === (me.data.displayName ?? '')}>
              Save
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}

function ApiKeys() {
  const queryClient = useQueryClient();
  const keys = useQuery(keysQuery);
  const [name, setName] = useState('');
  const [fresh, setFresh] = useState<string | null>(null);
  // Revoking a key cannot be taken back: ask once, in place.
  const [asking, setAsking] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (keyName: string) => unwrap(api.apiKeys.create({ body: { name: keyName } })),
    onSuccess: async (created) => {
      setFresh(created.key);
      setName('');
      await queryClient.invalidateQueries({ queryKey: keysQuery.queryKey });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => unwrap(api.apiKeys.revoke({ params: { id } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keysQuery.queryKey }),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) create.mutate(name.trim());
  }

  return (
    <Card>
      <Stack gap="sm">
        <div>
          <Text fw={700}>API keys</Text>
          <Text size="sm" c="dimmed">
            For agents that cannot sign in through the browser. A key acts as you, except that it cannot approve storyboards or make more keys.
          </Text>
        </div>
        {fresh && (
          <Alert color="green" title="Copy your new key now" withCloseButton onClose={() => setFresh(null)}>
            <Stack gap="xs" align="flex-start">
              <Text size="sm">It is shown only this once.</Text>
              <Code style={{ overflowWrap: 'anywhere' }}>{fresh}</Code>
              <Copy value={fresh} label="Copy key" />
            </Stack>
          </Alert>
        )}
        <form onSubmit={submit}>
          <Group align="flex-end">
            <TextInput label="Name" placeholder="Claude Code on my laptop" maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} style={{ flex: 1 }} />
            <Button type="submit" variant="default" loading={create.isPending} disabled={!name.trim()}>
              Create key
            </Button>
          </Group>
        </form>
        {keys.isPending ? (
          <Skeleton h={60} />
        ) : keys.isError ? (
          <LoadError title="Could not load your keys" error={keys.error} onRetry={() => keys.refetch()} />
        ) : keys.data.length === 0 ? (
          <Text size="sm" c="dimmed">
            You have no API keys.
          </Text>
        ) : (
          <Table.ScrollContainer minWidth={480}>
            <Table verticalSpacing={6}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Name</Table.Th>
                  <Table.Th>Key</Table.Th>
                  <Table.Th>Last used</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {keys.data.map((key) => (
                  <Table.Tr key={key.id}>
                    <Table.Td style={{ overflowWrap: 'anywhere' }}>{key.name}</Table.Td>
                    <Table.Td ff="monospace">{key.prefix}…</Table.Td>
                    <Table.Td>{key.lastUsedAt ? when(key.lastUsedAt) : 'Never'}</Table.Td>
                    <Table.Td ta="right">
                      {asking === key.id ? (
                        <Group gap={4} wrap="nowrap" justify="flex-end">
                          <Button size="compact-sm" color="red" data-danger loading={revoke.isPending && revoke.variables === key.id} onClick={() => revoke.mutate(key.id)}>
                            Revoke
                          </Button>
                          <Button size="compact-sm" variant="default" onClick={() => setAsking(null)}>
                            Keep
                          </Button>
                        </Group>
                      ) : (
                        <Button size="compact-sm" variant="default" c="red" onClick={() => setAsking(key.id)}>
                          Revoke
                        </Button>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Card>
  );
}

export function Settings({
  mcpUrl,
  mcpProblem,
  connectionName,
}: {
  mcpUrl: string | null;
  mcpProblem: string | null;
  connectionName: string | null;
}) {
  // "contentskills" unless this site has a name of its own (see page.tsx): then the agent is told the name as well,
  // or it would pick one itself, and the one it picks is "contentskills".
  const command = `claude mcp add --transport http ${connectionName ?? 'contentskills'} ${mcpUrl}`;
  const ask = connectionName ? `connect to ContentSkills at ${mcpUrl}, and name the connection ${connectionName}` : `connect to ContentSkills at ${mcpUrl}`;
  const local = Boolean(env.localToken);
  return (
    <Stack gap="lg" maw={760}>
      <div>
        <Title order={1}>Connect and settings</Title>
        <Text c="dimmed">Connect your coding agent, then ask it for a video.</Text>
      </div>
      <Card>
        {mcpUrl === null ? (
          // A wrong setting on the site: no address is better than a command that cannot connect.
          <Alert color="red" title="The address to connect your agent is not set up on this site">
            Whoever runs this site needs to fix one setting. {mcpProblem}
          </Alert>
        ) : (
          <Stack gap="sm">
            <div>
              <Text fw={700}>Connect your agent</Text>
              <Text size="sm">Tell your agent: “{ask}”. Then ask it for a video.</Text>
              <Text size="sm" c="dimmed">
                {local ? 'Or add this address to any MCP client yourself. On this computer no key or sign-in is needed.' : 'Or add this address to any MCP client yourself. It will open this site to sign you in.'}
              </Text>
            </div>
            <Group gap="xs">
              <Code style={{ overflowWrap: 'anywhere' }}>{mcpUrl}</Code>
              <Copy value={mcpUrl} />
            </Group>
            <Text size="sm" c="dimmed">
              {/* The repository carries .mcp.json, so Claude Code opened in that folder offers the connection itself. */}
              {local ? 'In Claude Code, open the ContentSkills folder and approve the server it offers: the folder carries the connection (.mcp.json). Anywhere else:' : 'In Claude Code:'}
            </Text>
            <Group gap="xs">
              <Code style={{ overflowWrap: 'anywhere' }}>{command}</Code>
              <Copy value={command} />
            </Group>
          </Stack>
        )}
      </Card>
      {/* A key is for an agent that cannot sign in through the browser; on the user's own computer none is needed. */}
      {!local && <ApiKeys />}
      <Profile />
      <VoiceKey />
      <MusicBeds />
      <Account />
    </Stack>
  );
}
