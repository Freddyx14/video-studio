'use client';

import { when } from '@/lib/clock';
import { Anchor, Button, Card, Group, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { LoadError } from '@/components/query-state';
import { projectsQuery } from '@/lib/queries/projects';
import { ago, videoState, type VideoState } from '@/lib/video-state';
import { api, unwrap } from '@/lib/api';
import { notifications } from '@mantine/notifications';
import { useRouter } from 'next/navigation';

const TONE: Record<VideoState, string> = { working: 'run', failed: 'fail', ask: 'todo', done: 'ok', idle: 'plain' };

export function Projects() {
  const projects = useQuery({ ...projectsQuery, refetchInterval: 8000 });
  const router = useRouter();
  // A worked example to look around in: a new project, filled by the service with the open-source repo's own example.
  const example = useMutation({
    mutationFn: async (which: 'faceless-ai-voice' | 'talking-head') => {
      const taken = new Set((projects.data ?? []).map((project) => project.name));
      let name = 'example';
      for (let n = 2; taken.has(name); n++) name = `example-${n}`;
      await unwrap(api.projects.create({ body: { name, storyboard: {} } }));
      await unwrap(api.jobs.start({ params: { name }, body: { kind: 'example', example: which } }));
      return name;
    },
    onSuccess: (name) => router.push(`/projects/${name}`),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  const [filter, setFilter] = useState<'all' | 'progress' | 'final' | 'archived'>('all');
  // What is put away shows only under "Archived".
  const live = (projects.data ?? []).filter((project) => !project.archivedAt);
  const archived = (projects.data ?? []).filter((project) => project.archivedAt);
  const shown = filter === 'archived' ? archived : live.filter((project) => filter === 'all' || (filter === 'final') === Boolean(project.finishedAt));

  return (
    <Stack gap="lg">
      <div>
        <Title order={1}>My videos</Title>
        <Text c="dimmed">Your agent writes each storyboard; you review and approve it here.</Text>
      </div>
      {projects.isPending ? (
        <SimpleGrid cols={{ base: 1, xs: 2, sm: 3, lg: 4, xl: 5 }}>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} style={{ aspectRatio: '9 / 19' }} />
          ))}
        </SimpleGrid>
      ) : projects.isError ? (
        <LoadError title="Could not load your videos" error={projects.error} onRetry={() => projects.refetch()} />
      ) : projects.data.length === 0 ? (
        <Card maw={640}>
          <Stack gap="xs">
            <Text fw={700}>No videos yet</Text>
            <Text size="sm" c="dimmed">
              Videos are made by your coding agent. Connect it to ContentSkills, then ask it for a video: it will write a
              storyboard and send you a link to review.
            </Text>
            <Group gap="sm">
              <Button component={Link} href="/settings" size="compact-md">
                Connect your agent
              </Button>
              <Button size="compact-md" variant="default" loading={example.isPending} onClick={() => example.mutate('faceless-ai-voice')}>
                Open an example video
              </Button>
            </Group>
            <Text size="xs" c="dimmed">
              The example is a finished storyboard made from a script: look around it, change it, make it.
            </Text>
          </Stack>
        </Card>
      ) : (
        <>
        <Text size="sm" c="dimmed">
          {live.length} of yours: {live.filter((project) => project.finishedAt).length} finished, {live.filter((project) => !project.finishedAt).length} in progress{archived.length ? ` · ${archived.length} archived` : ''}.
        </Text>
        <Group gap="xs">
          {([['all', 'All'], ['progress', 'In progress'], ['final', 'Finished'], ...(archived.length ? ([['archived', `Archived (${archived.length})`]] as const) : [])] as const).map(([value, label]) => (
            <Button key={value} size="compact-sm" variant="default" aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label}
            </Button>
          ))}
        </Group>
        {shown.length === 0 && (
          <Text size="sm" c="dimmed">
            {filter === 'archived' ? 'Nothing is archived.' : filter === 'all' && live.length === 0 ? 'All your videos are archived. See “Archived”.' : filter === 'final' ? 'No finished videos yet. Press “Finish video” on a video you are happy with.' : 'Every video here is finished.'}
          </Text>
        )}
        <SimpleGrid cols={{ base: 1, xs: 2, sm: 3, lg: 4, xl: 5 }}>
          {shown.map((project) => (
            <Card key={project.name} component={Link} href={`/projects/${project.name}`} p={0} style={{ overflow: 'hidden' }}>
              <div className="cs-preview">
                {project.preview?.kind === 'video' ? (
                  // Plays, silently, while the pointer is on the card.
                  <video
                    src={`${project.preview.url}#t=0.5`}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={(event) => void event.currentTarget.play().catch(() => undefined)}
                    onMouseLeave={(event) => event.currentTarget.pause()}
                  />
                ) : project.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={project.preview.url} alt="" loading="lazy" />
                ) : (
                  <span>{project.title ? 'Not drawn yet' : 'Just started'}</span>
                )}
              </div>
              <Stack gap="xs" p="md">
                <Text fw={650} lineClamp={2}>
                  {project.title ?? project.name}
                </Text>
                {project.title && (
                  <Text size="xs" c="dimmed" mt={-6} truncate>
                    {project.name}
                  </Text>
                )}
                <Group gap="xs">
                  <span className="cs-pill" data-tone={TONE[videoState(project).state]}>
                    {videoState(project).label}
                  </span>
                  <Text size="xs" c="dimmed">
                    {project.kind === 'footage' ? 'Talking head' : 'Faceless'}
                    {project.theme ? ` · ${project.theme}` : ''}
                  </Text>
                </Group>
                <Text size="xs" c="dimmed">
                  <span title={when(project.updatedAt)}>Changed {ago(project.updatedAt) === 'now' ? 'just now' : `${ago(project.updatedAt)} ago`}</span>
                </Text>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
        </>
      )}
    </Stack>
  );
}
