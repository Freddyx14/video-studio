'use client';

import { Alert, Anchor, Button, Center, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import type { AuthError } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { PRODUCT_NAME } from '@contentskills/api-schema';
import { env } from '@/lib/env';
import { authClient } from '@/lib/supabase/browser';

/** What the login project answers when asked for a code for an email it has no account for. */
const NO_ACCOUNT = new Set(['otp_disabled', 'signup_disabled', 'user_not_found']);
const TOO_MANY = new Set(['over_email_send_rate_limit', 'over_request_rate_limit']);
const unreachable = (failure: AuthError) => failure.name === 'AuthRetryableFetchError' || failure.status === 0;

type Problem = { text: string; noAccount?: boolean };

function sendProblem(failure: AuthError): Problem {
  if (NO_ACCOUNT.has(failure.code ?? '') || /signups? not allowed/i.test(failure.message)) return { text: 'No hay ninguna cuenta con ese correo.', noAccount: true };
  if (TOO_MANY.has(failure.code ?? '') || failure.status === 429) return { text: 'Pediste demasiados códigos en poco tiempo. Espera un minuto e inténtalo de nuevo.' };
  if (failure.code === 'email_address_invalid' || failure.code === 'validation_failed') return { text: 'Eso no parece un correo electrónico. Revísalo e inténtalo de nuevo.' };
  if (unreachable(failure)) return { text: 'No se pudo conectar con el servicio de inicio de sesión. Revisa tu conexión e inténtalo de nuevo.' };
  return { text: `No se pudo enviar el código (${failure.message}). Inténtalo de nuevo en un momento.` };
}

function verifyProblem(failure: AuthError): Problem {
  if (failure.code === 'otp_expired' || failure.status === 403) return { text: 'Ese código es incorrecto o ya venció. Revisa los dígitos o pide un código nuevo.' };
  if (TOO_MANY.has(failure.code ?? '') || failure.status === 429) return { text: 'Demasiados intentos en poco tiempo. Espera un minuto e inténtalo de nuevo.' };
  if (unreachable(failure)) return { text: 'No se pudo conectar con el servicio de inicio de sesión. Revisa tu conexión e inténtalo de nuevo.' };
  return { text: `No se pudo iniciar tu sesión (${failure.message}). Inténtalo de nuevo o pide un código nuevo.` };
}

/**
 * Sign-in with a one-time code sent by email, for a deployment whose accounts have no password
 * (NEXT_PUBLIC_SIGN_IN_METHOD=code). It never creates an account: an email nobody signed up with is told so.
 */
export function CodeSignIn({ next }: { next: string }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /** Ask for a code. `again`: from the code step, where the person is already waiting for one. */
  async function send(again: boolean) {
    setBusy(true);
    setProblem(null);
    setNotice(null);
    // shouldCreateUser: false is what keeps this page from ever making an account.
    const { error: failure } = await authClient().auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    setBusy(false);
    if (failure) return setProblem(sendProblem(failure));
    setCode('');
    setStep('code');
    if (again) setNotice('Va en camino un código nuevo. Solo sirve el más reciente.');
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    setNotice(null);
    const { data, error: failure } = await authClient().auth.verifyOtp({ email, token: code, type: 'email' });
    if (failure || !data.session) {
      setBusy(false);
      return setProblem(failure ? verifyProblem(failure) : { text: 'No se pudo iniciar tu sesión. Pide un código nuevo e inténtalo de nuevo.' });
    }
    // A full navigation, so the next page is served with the new session cookie.
    window.location.assign(next);
  }

  const heading = (
    <div>
      <Title order={2}>Inicia sesión</Title>
      <Text c="dimmed" size="sm">
        {PRODUCT_NAME}
      </Text>
    </div>
  );
  const alerts = (
    <>
      {problem && (
        <Alert color="red">
          {problem.text}
          {problem.noAccount && env.signUpUrl && (
            <>
              {' '}
              <Anchor href={env.signUpUrl} inherit>
                Crear una cuenta
              </Anchor>
            </>
          )}
        </Alert>
      )}
      {notice && <Alert color="blue">{notice}</Alert>}
    </>
  );

  return (
    <Center mih="100dvh" p="md">
      <Paper p="xl" w="100%" maw={400}>
        {step === 'email' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(false);
            }}
          >
            <Stack>
              {heading}
              {alerts}
              <TextInput
                label="Correo electrónico"
                description="Te enviaremos por correo un código de 6 dígitos para iniciar sesión."
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
              <Button type="submit" loading={busy} fullWidth>
                Enviarme un código
              </Button>
              {env.signUpUrl && (
                <Text size="sm" ta="center">
                  ¿Eres nuevo? <Anchor href={env.signUpUrl}>Crear una cuenta</Anchor>
                </Text>
              )}
            </Stack>
          </form>
        ) : (
          <form onSubmit={verify}>
            <Stack>
              {heading}
              {alerts}
              <TextInput
                label="Código"
                description={`El código de 6 dígitos que enviamos a ${email}. Puede tardar un minuto en llegar.`}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
                autoFocus
                value={code}
                // No maxLength: a code pasted as "123 456" would be cut to "123 45" before the spaces are taken out.
                onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
              />
              <Button type="submit" loading={busy} disabled={code.length !== 6} fullWidth>
                Iniciar sesión
              </Button>
              <Group justify="space-between">
                <Anchor
                  component="button"
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setStep('email');
                    setCode('');
                    setProblem(null);
                    setNotice(null);
                  }}
                >
                  Usar otro correo
                </Anchor>
                <Anchor component="button" type="button" size="sm" disabled={busy} onClick={() => void send(true)}>
                  Enviar un código nuevo
                </Anchor>
              </Group>
            </Stack>
          </form>
        )}
      </Paper>
    </Center>
  );
}
