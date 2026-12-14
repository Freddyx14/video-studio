'use client';

import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import Link from 'next/link';

/** If a storyboard is in a shape this page cannot draw, say so and leave a way out, rather than a blank screen. */
export default function ProjectError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Alert color="red" title="No se pudo mostrar este video" maw={640}>
      <Stack gap="sm" align="flex-start">
        <Text size="sm">Su storyboard tiene un formato que esta página no puede mostrar. Pídele a tu agente que lo revise y lo guarde de nuevo; la página funcionará cuando sea válido.</Text>
        <Group gap="xs">
          <Button size="xs" variant="default" onClick={reset}>
            Reintentar
          </Button>
          <Button size="xs" variant="default" component={Link} href="/">
            Volver a mis videos
          </Button>
        </Group>
      </Stack>
    </Alert>
  );
}
