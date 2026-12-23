'use client';

import { Button, CopyButton, Stack, Text, Textarea } from '@mantine/core';
import { useId, useState } from 'react';

/** The button every request is copied with. */
export function CopyRequest({ value, label = 'Copiar pedido', primary, small }: { value: string; label?: string; primary?: boolean; small?: boolean }) {
  return (
    <CopyButton value={value} timeout={2500}>
      {({ copied, copy }) => (
        <Button size={small ? 'compact-sm' : 'sm'} variant={primary ? 'filled' : 'default'} onClick={copy} style={{ alignSelf: 'flex-start' }}>
          <span aria-live="polite">{copied ? 'Copiado. Pégalo en tu agente' : label}</span>
        </Button>
      )}
    </CopyButton>
  );
}

/** A request the person can complete before copying it. Give it a `key` per item, so each one starts afresh. */
export function EditableRequest({ request }: { request: string }) {
  const [text, setText] = useState(request);
  const hint = useId();
  return (
    <Stack gap="xs">
      <Textarea label="Pídeselo a tu agente" autosize minRows={4} maxRows={10} value={text} onChange={(event) => setText(event.currentTarget.value)} aria-describedby={hint} />
      <Text id={hint} size="xs" c="dimmed">
        {/\[[^\]]+\]/.test(text) ? 'Completa lo que está entre [corchetes], copia el pedido y pégalo en el chat de tu agente.' : 'Copia el pedido y pégalo en el chat de tu agente.'}
      </Text>
      <CopyRequest value={text} primary />
    </Stack>
  );
}
