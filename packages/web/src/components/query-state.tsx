'use client';

import { Alert, Button, Stack, Text } from '@mantine/core';

/** The one way a failed load is shown: what went wrong and a way to retry. */
export function LoadError({ title, error, onRetry }: { title: string; error: Error; onRetry: () => void }) {
  return (
    <Alert color="red" title={title} maw={560}>
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{error.message}</Text>
        <Button size="xs" variant="default" onClick={onRetry}>
          Reintentar
        </Button>
      </Stack>
    </Alert>
  );
}
