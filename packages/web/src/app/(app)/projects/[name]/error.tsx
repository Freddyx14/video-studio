'use client';

import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import Link from 'next/link';

/** If a storyboard is in a shape this page cannot draw, say so and leave a way out, rather than a blank screen. */
export default function ProjectError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Alert color="red" title="This video could not be shown" maw={640}>
      <Stack gap="sm" align="flex-start">
        <Text size="sm">Its storyboard is in a shape this page cannot draw. Ask your agent to check and save it again; the page works once it is valid.</Text>
        <Group gap="xs">
          <Button size="xs" variant="default" onClick={reset}>
            Try again
          </Button>
          <Button size="xs" variant="default" component={Link} href="/">
            Back to my videos
          </Button>
        </Group>
      </Stack>
    </Alert>
  );
}
