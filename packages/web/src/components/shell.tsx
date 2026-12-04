'use client';

import { Anchor, AppShell, Burger, Button, Group, ScrollArea, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { meQuery } from '@/lib/queries/me';
import { ago, videoState } from '@/lib/video-state';
import { projectsQuery } from '@/lib/queries/projects';
import { env } from '@/lib/env';
import { authClient } from '@/lib/supabase/browser';

const LINKS = [
  { href: '/', label: 'My videos' },
  { href: '/library', label: 'Library' },
  { href: '/studio', label: 'Brand Studio' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/settings', label: 'Connect and settings' },
];

/** The dashboard's layout: a white sidebar with the user's videos first, then the library. */
export function Shell({ children }: { children: ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useQuery(meQuery);
  const projects = useQuery({ ...projectsQuery, refetchInterval: 8000 });

  async function signOut() {
    await authClient().auth.signOut();
    queryClient.clear();
    router.replace('/login');
    router.refresh();
  }

  const mine = projects.data?.filter((project) => !project.archivedAt).slice(0, 8) ?? [];
  const titles = new Map<string, number>();
  for (const project of mine) if (project.title) titles.set(project.title, (titles.get(project.title) ?? 0) + 1);
  return (
    <AppShell
      header={{ height: { base: 52, sm: 0 } }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={{ base: 'md', sm: 40 }}
      styles={{
        navbar: { background: 'var(--cs-side)', border: 0, boxShadow: '1px 0 0 var(--cs-line)' },
        header: { background: 'var(--cs-page)', border: 0, boxShadow: '0 1px 0 var(--cs-line)' },
        main: { background: 'var(--cs-page)' },
      }}
    >
      <AppShell.Header hiddenFrom="sm">
        <Group h="100%" px="md" gap="sm">
          <Burger opened={opened} onClick={toggle} size="sm" aria-label="Menu" />
          <Text component={Link} href="/" fw={800} ff='"Dash Head", "Dash Text", sans-serif' lts="-0.03em" c="var(--cs-ink)" style={{ textDecoration: 'none' }} onClick={close}>
            ContentSkills
          </Text>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="26px 18px">
        <AppShell.Section>
          <Link href="/" className="cs-brand" onClick={close}>
            <span>Blotato</span>
            ContentSkills
          </Link>
        </AppShell.Section>

        {/* The pages stay put; only the list of videos under them scrolls. */}
        <AppShell.Section mt={22}>
        <nav className="cs-nav" style={{ borderBottom: '1px solid var(--cs-line)', paddingBottom: 14 }}>
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} data-active={(link.href === '/' ? pathname === '/' || pathname.startsWith('/projects') : pathname.startsWith(link.href)) || undefined} onClick={close}>
              {link.label}
            </Link>
          ))}
        </nav>
        </AppShell.Section>

        <AppShell.Section grow component={ScrollArea} scrollbars="y" mt={18} mx={-18} px={18}>
          <Stack gap={22}>
            <div>
              <h2 className="cs-side-h">My videos</h2>
              {projects.isPending ? null : projects.isError ? (
                <Text size="sm" c="dimmed">
                  Your videos could not be loaded.{' '}
                  <Anchor component="button" type="button" size="sm" onClick={() => void projects.refetch()}>
                    Try again
                  </Anchor>
                </Text>
              ) : mine.length === 0 ? (
                <Text size="sm" c="dimmed">
                  No videos yet. Ask your agent to make one.
                </Text>
              ) : (
                <Stack gap={2}>
                  {mine.map((project) => {
                    const { state, label } = videoState(project);
                    return (
                      <Link key={project.name} href={`/projects/${project.name}`} className="cs-vid" data-state={state} data-active={pathname === `/projects/${project.name}` || undefined} onClick={close}>
                        <b>{project.title ?? project.name}</b>
                        {/* Two videos with the same title are told apart by the name the agent knows them by. */}
                        {project.title && titles.get(project.title)! > 1 && <em>{project.name}</em>}
                        <small>
                          <i />
                          {label}
                          <time dateTime={project.updatedAt}>{ago(project.updatedAt)}</time>
                        </small>
                      </Link>
                    );
                  })}
                </Stack>
              )}
            </div>

          </Stack>
        </AppShell.Section>

        <AppShell.Section>
          <Stack gap={8}>
            {env.localToken ? (
              // Running on the user's own computer: no account, so nothing to sign out of.
              <Text size="xs" c="dimmed">
                Running on this computer
              </Text>
            ) : (
              <>
                <Text size="xs" c="dimmed" truncate>
                  {me.data?.displayName ?? me.data?.email ?? ''}
                </Text>
                <Button variant="default" size="xs" onClick={signOut} w="fit-content">
                  Sign out
                </Button>
              </>
            )}
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        <div style={{ maxWidth: 1500 }}>{children}</div>
      </AppShell.Main>
    </AppShell>
  );
}
