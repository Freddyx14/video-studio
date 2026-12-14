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
import { PRODUCT_NAME } from '@contentskills/api-schema';

const keysQuery = queryOptions({
  queryKey: ['api-keys'],
  queryFn: async () => (await unwrap(api.apiKeys.list())).keys,
});

function Copy({ value, label = 'Copiar' }: { value: string; label?: string }) {
  return (
    <CopyButton value={value}>
      {({ copied, copy }) => (
        <Button size="compact-sm" variant="default" onClick={copy}>
          {copied ? 'Copiado' : label}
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
      notifications.show({ message: 'Guardado.' });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  if (me.isPending) return <Skeleton h={120} />;
  if (me.isError) return <LoadError title="No se pudo cargar tu cuenta" error={me.error} onRetry={() => me.refetch()} />;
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
            <Text fw={700}>Tu cuenta</Text>
            <Text size="sm" c="dimmed">
              {me.data.email ?? 'Esta cuenta no tiene correo'}
            </Text>
          </div>
          <Group align="flex-end">
            <TextInput label="Nombre para mostrar" maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} style={{ flex: 1 }} />
            <Button type="submit" variant="default" loading={save.isPending} disabled={trimmed === (me.data.displayName ?? '')}>
              Guardar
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
          <Text fw={700}>Claves de API</Text>
          <Text size="sm" c="dimmed">
            Para agentes que no pueden iniciar sesión desde el navegador. Una clave actúa como tú, pero no puede aprobar storyboards ni crear más claves.
          </Text>
        </div>
        {fresh && (
          <Alert color="green" title="Copia tu clave nueva ahora" withCloseButton onClose={() => setFresh(null)}>
            <Stack gap="xs" align="flex-start">
              <Text size="sm">Solo se muestra esta vez.</Text>
              <Code style={{ overflowWrap: 'anywhere' }}>{fresh}</Code>
              <Copy value={fresh} label="Copiar clave" />
            </Stack>
          </Alert>
        )}
        <form onSubmit={submit}>
          <Group align="flex-end">
            <TextInput label="Nombre" placeholder="Claude Code en mi laptop" maxLength={80} value={name} onChange={(event) => setName(event.currentTarget.value)} style={{ flex: 1 }} />
            <Button type="submit" variant="default" loading={create.isPending} disabled={!name.trim()}>
              Crear clave
            </Button>
          </Group>
        </form>
        {keys.isPending ? (
          <Skeleton h={60} />
        ) : keys.isError ? (
          <LoadError title="No se pudieron cargar tus claves" error={keys.error} onRetry={() => keys.refetch()} />
        ) : keys.data.length === 0 ? (
          <Text size="sm" c="dimmed">
            No tienes claves de API.
          </Text>
        ) : (
          <Table.ScrollContainer minWidth={480}>
            <Table verticalSpacing={6}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Nombre</Table.Th>
                  <Table.Th>Clave</Table.Th>
                  <Table.Th>Último uso</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {keys.data.map((key) => (
                  <Table.Tr key={key.id}>
                    <Table.Td style={{ overflowWrap: 'anywhere' }}>{key.name}</Table.Td>
                    <Table.Td ff="monospace">{key.prefix}…</Table.Td>
                    <Table.Td>{key.lastUsedAt ? when(key.lastUsedAt) : 'Nunca'}</Table.Td>
                    <Table.Td ta="right">
                      {asking === key.id ? (
                        <Group gap={4} wrap="nowrap" justify="flex-end">
                          <Button size="compact-sm" color="red" data-danger loading={revoke.isPending && revoke.variables === key.id} onClick={() => revoke.mutate(key.id)}>
                            Revocar
                          </Button>
                          <Button size="compact-sm" variant="default" onClick={() => setAsking(null)}>
                            Conservar
                          </Button>
                        </Group>
                      ) : (
                        <Button size="compact-sm" variant="default" c="red" onClick={() => setAsking(key.id)}>
                          Revocar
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
  const ask = connectionName ? `conéctate a ${PRODUCT_NAME} en ${mcpUrl} y ponle ${connectionName} a la conexión` : `conéctate a ${PRODUCT_NAME} en ${mcpUrl}`;
  const local = Boolean(env.localToken);
  return (
    <Stack gap="lg" maw={760}>
      <div>
        <Title order={1}>Conexión y ajustes</Title>
        <Text c="dimmed">Conecta tu agente de código y luego pídele un video.</Text>
      </div>
      <Card>
        {mcpUrl === null ? (
          // A wrong setting on the site: no address is better than a command that cannot connect.
          <Alert color="red" title="La dirección para conectar tu agente no está configurada en este sitio">
            Quien administra este sitio debe corregir un ajuste. {mcpProblem}
          </Alert>
        ) : (
          <Stack gap="sm">
            <div>
              <Text fw={700}>Conecta tu agente</Text>
              <Text size="sm">Dile a tu agente: «{ask}». Luego pídele un video.</Text>
              <Text size="sm" c="dimmed">
                {local ? 'O agrega tú mismo esta dirección a cualquier cliente MCP. En esta computadora no hace falta clave ni iniciar sesión.' : 'O agrega tú mismo esta dirección a cualquier cliente MCP. Abrirá este sitio para iniciar tu sesión.'}
              </Text>
            </div>
            <Group gap="xs">
              <Code style={{ overflowWrap: 'anywhere' }}>{mcpUrl}</Code>
              <Copy value={mcpUrl} />
            </Group>
            <Text size="sm" c="dimmed">
              {/* The repository carries .mcp.json, so Claude Code opened in that folder offers the connection itself. */}
              {local ? `En Claude Code, abre la carpeta de ${PRODUCT_NAME} y aprueba el servidor que te ofrece: la carpeta ya trae la conexión (.mcp.json). En cualquier otro lugar:` : 'En Claude Code:'}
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
