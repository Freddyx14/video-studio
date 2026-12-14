'use client';

import { Alert, Button, Center, Code, Group, Loader, Paper, Stack, Text, Title } from '@mantine/core';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authClient } from '@/lib/supabase/browser';

interface Request {
  clientName: string;
  redirectUri: string;
  email: string;
}

type Details = ReturnType<ReturnType<typeof authClient>['auth']['oauth']['getAuthorizationDetails']>;
const lookups = new Map<string, Details>();
/**
 * Asked once per request, however often the page renders: looking up a request
 * the user has already granted completes it, so a second lookup would fail.
 */
function detailsOf(authorizationId: string): Details {
  let lookup = lookups.get(authorizationId);
  if (!lookup) lookups.set(authorizationId, (lookup = authClient().auth.oauth.getAuthorizationDetails(authorizationId)));
  return lookup;
}

/**
 * Where the auth project sends a user when an MCP client asks to act for them.
 * Approving hands the client a token for this account; the page says so plainly.
 */
export function Consent() {
  const authorizationId = useSearchParams().get('authorization_id');
  const [request, setRequest] = useState<Request | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<'approve' | 'deny' | null>(null);

  useEffect(() => {
    if (!authorizationId) return setError('A este enlace le falta la solicitud de autorización. Empieza de nuevo desde tu app.');
    let current = true;
    void detailsOf(authorizationId).then(({ data, error: failure }) => {
      if (!current) return;
      if (failure || !data) return setError(failure?.message ?? 'Esta solicitud venció. Empieza de nuevo desde tu app.');
      // Already granted earlier: go straight back to the app.
      if (!('authorization_id' in data)) return window.location.assign(data.redirect_url);
      setRequest({ clientName: data.client.name, redirectUri: data.redirect_uri, email: data.user.email });
    });
    return () => {
      current = false;
    };
  }, [authorizationId]);

  async function decide(choice: 'approve' | 'deny') {
    if (!authorizationId) return;
    setDeciding(choice);
    const oauth = authClient().auth.oauth;
    const { data, error: failure } = await (choice === 'approve' ? oauth.approveAuthorization(authorizationId) : oauth.denyAuthorization(authorizationId));
    if (failure || !data) {
      setDeciding(null);
      return setError(failure?.message ?? 'No funcionó. Empieza de nuevo desde tu app.');
    }
    window.location.assign(data.redirect_url);
  }

  return (
    <Center mih="100dvh" p="md">
      <Paper p="xl" w="100%" maw={460}>
        {error ? (
          <Alert color="red" title="No se pudo conectar la app">
            {error}
          </Alert>
        ) : !request ? (
          <Group justify="center">
            <Loader size="sm" />
          </Group>
        ) : (
          <Stack>
            <div>
              <Title order={2} style={{ overflowWrap: 'anywhere' }}>
                ¿Conectar {request.clientName}?
              </Title>
              <Text c="dimmed" size="sm">
                Sesión iniciada como {request.email}
              </Text>
            </div>
            <Text size="sm">
              Podrá leer y cambiar tus videos, storyboards y temas. No puede aprobar un storyboard por ti ni crear claves de API.
            </Text>
            <Text size="sm" c="dimmed">
              Te enviaremos de vuelta a <Code style={{ overflowWrap: 'anywhere' }}>{request.redirectUri}</Code>
            </Text>
            <Group justify="flex-end">
              <Button variant="default" loading={deciding === 'deny'} disabled={deciding === 'approve'} onClick={() => decide('deny')}>
                Cancelar
              </Button>
              <Button loading={deciding === 'approve'} disabled={deciding === 'deny'} onClick={() => decide('approve')}>
                Conectar
              </Button>
            </Group>
          </Stack>
        )}
      </Paper>
    </Center>
  );
}
