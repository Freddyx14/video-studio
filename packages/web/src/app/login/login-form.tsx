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
    if (!data.session) return setNotice('Check your email to confirm your account, then sign in.');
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
              <Title order={2}>{signingIn ? 'Sign in' : 'Create your account'}</Title>
              <Text c="dimmed" size="sm">
                ContentSkills
              </Text>
            </div>
            {error && <Alert color="red">{error}</Alert>}
            {notice && <Alert color="blue">{notice}</Alert>}
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
            />
            <PasswordInput
              label="Password"
              autoComplete={signingIn ? 'current-password' : 'new-password'}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
            <Button type="submit" loading={busy} fullWidth>
              {signingIn ? 'Sign in' : 'Create account'}
            </Button>
            <Text size="sm" ta="center">
              {signingIn ? 'New here? ' : 'Already have an account? '}
              {signingIn && env.signUpUrl ? (
                // A deployment whose accounts are made elsewhere sends people there; the form on this page is then never shown.
                <Anchor href={env.signUpUrl}>Create an account</Anchor>
              ) : (
                <Anchor
                  component="button"
                  type="button"
                  onClick={() => {
                    setMode(signingIn ? 'sign-up' : 'sign-in');
                    setError(null);
                  }}
                >
                  {signingIn ? 'Create an account' : 'Sign in'}
                </Anchor>
              )}
            </Text>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
}
