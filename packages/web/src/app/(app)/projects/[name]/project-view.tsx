'use client';

import { when } from '@/lib/clock';
import type { Project } from '@contentskills/api-schema';
import { ActionIcon, Anchor, Button, Code, Group, Menu, Modal, ScrollArea, Skeleton, Stack, Tabs, Text, TextInput, Title, Tooltip } from '@mantine/core';
import { useDisclosure, useLocalStorage } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApprovalBadge } from '@/components/approval-badge';
import { SidebarIcon } from '@/components/shell';
import { LoadError } from '@/components/query-state';
import { api, unwrap } from '@/lib/api';
import { themeHref } from '@/lib/queries/library';
import { projectKeys, projectQuery, revisionsQuery } from '@/lib/queries/projects';
import { Notes } from './notes';
import { Renders } from './renders';
import { ProjectFiles } from './project-files';
import { ReviewMode } from './review-mode';
import { useReviewFocus } from '@/lib/review-focus';
import { StoryboardMode } from './storyboard-mode';

function History({ name, revision }: { name: string; revision: number }) {
  const queryClient = useQueryClient();
  const revisions = useQuery(revisionsQuery(name));
  const restore = useMutation({
    mutationFn: (target: number) => unwrap(api.projects.restoreRevision({ params: { name, revision: target } })),
    onSuccess: async (project) => {
      setAsking(null);
      queryClient.setQueryData(projectKeys.one(name), project);
      await queryClient.invalidateQueries({ queryKey: projectKeys.revisions(name) });
      notifications.show({ message: 'Storyboard restored.' });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  // Restoring replaces the storyboard on the page: ask first, in place.
  const [asking, setAsking] = useState<number | null>(null);
  if (revisions.isPending) return <Skeleton h={120} />;
  if (revisions.isError) return <LoadError title="Could not load the history" error={revisions.error} onRetry={() => revisions.refetch()} />;
  const who = (source: string) => (source === 'mcp' ? 'your agent' : source === 'web' ? 'you' : source === 'worker' ? 'a change to the video' : 'your agent');
  return (
    <Stack gap="xs" maw={640}>
      {revisions.data.map((entry) => (
        <Group key={entry.revision} justify="space-between">
          <Text size="sm">
            <span className="cs-count">Version {entry.revision}</span> {when(entry.createdAt)} · by {who(entry.source)}
          </Text>
          {entry.revision === revision ? (
            <span className="cs-pill" data-tone="plain">
              Current
            </span>
          ) : asking === entry.revision ? (
            <Group gap={6}>
              <Text size="sm">Replace the current storyboard with version {entry.revision}?</Text>
              <Button size="compact-sm" loading={restore.isPending && restore.variables === entry.revision} onClick={() => restore.mutate(entry.revision)}>
                Restore
              </Button>
              <Button size="compact-sm" variant="default" onClick={() => setAsking(null)}>
                Keep
              </Button>
            </Group>
          ) : (
            <Button size="compact-sm" variant="default" onClick={() => setAsking(entry.revision)}>
              Restore
            </Button>
          )}
        </Group>
      ))}
    </Stack>
  );
}

/** Everything behind the two main screens: the user's files, what was made, all notes, the history, and what the agent reads. */
function Details({ project }: { project: Project }) {
  return (
    <Tabs defaultValue="renders" keepMounted={false}>
      <Tabs.List mb="md" className="cs-subtabs">
        <Tabs.Tab value="files">Your files</Tabs.Tab>
        <Tabs.Tab value="renders">What was made</Tabs.Tab>
        <Tabs.Tab value="notes">All notes</Tabs.Tab>
        <Tabs.Tab value="history">Earlier storyboards</Tabs.Tab>
        <Tabs.Tab value="agent">For your agent</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="renders">
        <Renders project={project} />
      </Tabs.Panel>
      <Tabs.Panel value="files">
        <ProjectFiles project={project} />
      </Tabs.Panel>
      <Tabs.Panel value="notes">
        <Notes project={project} />
      </Tabs.Panel>
      <Tabs.Panel value="history">
        <History name={project.name} revision={project.revision} />
      </Tabs.Panel>
      <Tabs.Panel value="agent">
        <Stack gap="md">
          {project.check.summary && (
            <div>
              <div className="cs-kicker">Scene by scene</div>
              <Code block mt={6}>
                {project.check.summary}
              </Code>
            </div>
          )}
          <div>
            <div className="cs-kicker">Storyboard file</div>
            <ScrollArea.Autosize mah={640} mt={6}>
              <Code block>{JSON.stringify(project.storyboard, null, 2)}</Code>
            </ScrollArea.Autosize>
          </div>
        </Stack>
      </Tabs.Panel>
    </Tabs>
  );
}

type View = 'storyboard' | 'review' | 'details';

export function ProjectView({ name }: { name: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const project = useQuery(projectQuery(name));
  const [confirming, confirm] = useDisclosure(false);
  const [chosen, setChosen] = useState<View | null>(null);
  const focus = useReviewFocus();
  // The same remembered choice the layout reads: while the sidebar is away, the button that brings it back is in this page's header row.
  const [sidebarHidden, setSidebarHidden] = useLocalStorage({ key: 'cs-sidebar-hidden-review', defaultValue: true });

  const remove = useMutation({
    mutationFn: () => unwrap(api.projects.delete({ params: { name } })),
    onSuccess: async () => {
      notifications.show({ message: 'Video deleted.' });
      router.replace('/');
      queryClient.removeQueries({ queryKey: projectKeys.one(name) });
      await queryClient.invalidateQueries({ queryKey: projectKeys.list });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  // Rename and "make a copy" ask for a name; archive just happens and can be taken back.
  const [naming, setNaming] = useState<'rename' | 'copy' | null>(null);
  const [newName, setNewName] = useState('');
  const nameOk = /^[a-z0-9][a-z0-9-]{0,59}$/.test(newName);
  const done = async (next: { name: string }, message: string) => {
    notifications.show({ message });
    setNaming(null);
    await queryClient.invalidateQueries({ queryKey: projectKeys.list });
    if (next.name !== name) router.replace(`/projects/${next.name}`);
    else await queryClient.invalidateQueries({ queryKey: projectKeys.one(name) });
  };
  const change = useMutation({
    mutationFn: (body: { name?: string; archived?: boolean }) => unwrap(api.projects.update({ params: { name }, body })),
    onSuccess: (next, body) => done(next, body.name ? 'Renamed.' : next.archivedAt ? 'Put away. Find it under “Archived” in My videos.' : 'Back in My videos.'),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  const copy = useMutation({
    mutationFn: () => unwrap(api.projects.duplicate({ params: { name }, body: { name: newName } })),
    onSuccess: (next) => done(next, 'Copied. This is the copy: its storyboard and uploads, ready to change.'),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  if (project.isPending) return <Skeleton h={300} />;
  if (project.isError) {
    return (
      <Stack align="flex-start">
        <LoadError title="Could not load this video" error={project.error} onRetry={() => project.refetch()} />
        <Anchor component={Link} href="/" size="sm">
          Back to my videos
        </Anchor>
      </Stack>
    );
  }

  const data = project.data;
  const made = data.madeAt !== null;
  // Before there is a video the storyboard is the page; after, the review is.
  const view: View = chosen ?? (made ? 'review' : 'storyboard');
  const valid = data.check.problems.length === 0;

  // What the video is: beside the title, except in the review editor, where the header is one slim row.
  const meta = (
          <Group gap="xs" wrap="nowrap">
            {data.finishedAt ? (
              <span className="cs-pill" data-tone="ok">
                Finished
              </span>
            ) : (
              <ApprovalBadge approval={data.approval} valid={valid} made={made} />
            )}
            <Text size="sm" c="dimmed">
              {data.kind === 'footage' ? 'Talking head' : 'Faceless'}
              {data.duration ? ` · ${Math.round(data.duration)} s` : ''}
            </Text>
            {data.theme && (
              <Text size="sm" c="dimmed">
                · theme{' '}
                <Anchor component={Link} href={themeHref(data.theme)} c="dimmed" underline="always">
                  {data.theme}
                </Anchor>
              </Text>
            )}
          </Group>
  );
  const menu = (
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <Button variant="default" aria-label="More">
              ⋯
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {/* What the review editor offers for the whole video, kept out of its slim header. */}
            {focus?.download && (
              <Menu.Item component="a" href={focus.download.url} download={focus.download.name}>
                Download the video
              </Menu.Item>
            )}
            {focus?.sheet && (
              <Menu.Item component="a" href={focus.sheet} target="_blank" rel="noreferrer">
                Quality check picture
              </Menu.Item>
            )}
            {(focus?.download || focus?.sheet) && <Menu.Divider />}
            <Menu.Item
              onClick={() => {
                setNewName(name);
                setNaming('rename');
              }}
            >
              Edit title
            </Menu.Item>
            <Menu.Item
              onClick={() => {
                setNewName(`${name}-copy`.slice(0, 60));
                setNaming('copy');
              }}
            >
              Make a copy
            </Menu.Item>
            {/* Putting a video away is offered on its Storyboard and Details views, not in the review editor's menu. One already put away can be brought back from anywhere. */}
            {project.data.archivedAt ? (
              <Menu.Item onClick={() => change.mutate({ archived: false })}>Bring back from the archive</Menu.Item>
            ) : (
              view !== 'review' && <Menu.Item onClick={() => change.mutate({ archived: true })}>Archive</Menu.Item>
            )}
            <Menu.Divider />
            <Menu.Item c="red" onClick={confirm.open}>
              Delete this video
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
  );
  const tabs = (
      <Tabs value={view} onChange={(value) => value && setChosen(value as View)} keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="storyboard">Storyboard</Tabs.Tab>
          <Tabs.Tab value="review" disabled={!made} title={made ? undefined : 'Available once the video is made'}>
            Review
          </Tabs.Tab>
          <Tabs.Tab value="details">Details</Tabs.Tab>
        </Tabs.List>
      </Tabs>
  );
  const reviewing = view === 'review';

  return (
    <Stack gap={reviewing ? 'sm' : 'md'}>
      {reviewing ? (
        // The review editor: one slim row, so the video gets the height.
        <Group gap="sm" wrap="nowrap" className="cs-slim-head">
          {sidebarHidden && (
            <Tooltip label="Show the sidebar">
              <ActionIcon variant="subtle" color="gray" visibleFrom="sm" aria-label="Show the sidebar" onClick={() => setSidebarHidden(false)} style={{ marginLeft: -6 }}>
                <SidebarIcon />
              </ActionIcon>
            </Tooltip>
          )}
          <Anchor component={Link} href="/" size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
            ← My videos
          </Anchor>
          <Title order={1} fz={18} title={data.title ?? data.name} style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.title ?? data.name}
          </Title>
          {tabs}
          <div id="cs-project-actions" style={{ marginLeft: 'auto' }} />
          {menu}
        </Group>
      ) : (
        <>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            {/* The title and what the video is share a line, so the page under them starts sooner. */}
            <Group gap="sm" align="center" style={{ minWidth: 0, flex: 1, rowGap: 4 }}>
              <Title order={1} style={{ overflowWrap: 'anywhere' }}>
                {data.title ?? data.name}
              </Title>
              {meta}
            </Group>
            {menu}
          </Group>

          {/* The tabs and the open tab's own actions share a row: a tab draws its buttons into #cs-project-actions. */}
          <Group justify="space-between" gap="sm" style={{ rowGap: 8 }}>
            {tabs}
            <div id="cs-project-actions" />
          </Group>
        </>
      )}

      {view === 'storyboard' && <StoryboardMode project={data} />}
      {view === 'review' && <ReviewMode project={data} />}
      {view === 'details' && <Details project={data} />}

      <Modal opened={naming !== null} onClose={() => setNaming(null)} title={naming === 'copy' ? 'Make a copy of this video' : 'Rename this video'}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!nameOk) return;
            if (naming === 'copy') copy.mutate();
            else change.mutate({ name: newName });
          }}
        >
          <Stack>
            <TextInput
              label={naming === 'copy' ? 'Name of the copy' : 'New name'}
              description="Lowercase letters, numbers and hyphens. Your agent refers to the video by this name; its title comes from the storyboard."
              value={newName}
              onChange={(event) => setNewName(event.currentTarget.value.toLowerCase())}
              error={newName && !nameOk ? 'Use lowercase letters, numbers and hyphens, starting with a letter or number.' : undefined}
              data-autofocus
            />
            {naming === 'copy' && (
              <Text size="sm" c="dimmed">
                The copy gets the storyboard and the files you uploaded. Videos already made, notes and your approval stay with the original.
              </Text>
            )}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setNaming(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!nameOk || (naming === 'rename' && newName === name)} loading={change.isPending || copy.isPending}>
                {naming === 'copy' ? 'Make the copy' : 'Rename'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal opened={confirming} onClose={confirm.close} title={`Delete ${data.title ?? data.name}?`}>
        <Stack>
          <Text size="sm">The storyboard, its history and its videos will be deleted. This cannot be undone.</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={confirm.close}>
              Keep it
            </Button>
            <Button color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete video
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
