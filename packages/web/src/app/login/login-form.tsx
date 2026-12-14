'use client';

import {
  Alert,
  Anchor,
  Button,
  Center,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PRODUCT_NAME } from '@contentskills/api-schema';
import { env } from '@/lib/env';
import { authClient } from '@/lib/supabase/browser';
import { CodeSignIn } from './code-sign-in';

type Mode = 'sign-in' | 'sign-up';

/** Only follow same-site paths, so a crafted link cannot redirect elsewhere. */
const safeNext = (next: string | null) => (next && /^\/(?![/\\])[^\\]*$/.test(next) ? next : '/');

export function LoginForm() {
  const next = safeNext(useSearchParams().get('next'));
  // Fixed when the app is built: a deployment shows one of the two forms, never both.
  return env.signInMethod === 'code' ? <CodeSignIn next={next} /> : <PasswordForm next={next} />;
}

function PasswordForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const auth = authClient().auth;
    const { data, error: failure } =
      mode === 'sign-in'
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password });
    setBusy(false);

    if (failure) return setError(failure.message);
    if (!data.session) return setNotice('Revisa tu correo para confirmar tu cuenta y luego inicia sesión.');
    // A full navigation, so the next page is served with the new session cookie.
    window.location.assign(next);
  }

  const signingIn = mode === 'sign-in';
  return (
    <Center mih="100dvh" p="md">
      <Paper p="xl" w="100%" maw={400}>
        <form onSubmit={submit}>
          <Stack>
            <div>
              <Title order={2}>{signingIn ? 'Inicia sesión' : 'Crea tu cuenta'}</Title>
              <Text c="dimmed" size="sm">
                {PRODUCT_NAME}
              </Text>
            </div>
            {error && <Alert color="red">{error}</Alert>}
            {notice && <Alert color="blue">{notice}</Alert>}
            <TextInput
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
            />
            <PasswordInput
              label="Contraseña"
              autoComplete={signingIn ? 'current-password' : 'new-password'}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
            <Button type="submit" loading={busy} fullWidth>
              {signingIn ? 'Iniciar sesión' : 'Crear cuenta'}
            </Button>
            <Text size="sm" ta="center">
              {signingIn ? '¿Eres nuevo? ' : '¿Ya tienes una cuenta? '}
              {signingIn && env.signUpUrl ? (
                // A deployment whose accounts are made elsewhere sends people there; the form on this page is then never shown.
                <Anchor href={env.signUpUrl}>Crear una cuenta</Anchor>
              ) : (
                <Anchor
                  component="button"
                  type="button"
                  onClick={() => {
                    setMode(signingIn ? 'sign-up' : 'sign-in');
                    setError(null);
                  }}
                >
                  {signingIn ? 'Crear una cuenta' : 'Iniciar sesión'}
                </Anchor>
              )}
            </Text>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
}
