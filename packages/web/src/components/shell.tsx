'use client';

import { ActionIcon, Anchor, AppShell, Burger, Button, Group, ScrollArea, Stack, Text, Tooltip } from '@mantine/core';
import { useDisclosure, useLocalStorage } from '@mantine/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { meQuery } from '@/lib/queries/me';
import { ago, videoState } from '@/lib/video-state';
import { projectsQuery } from '@/lib/queries/projects';
import { env } from '@/lib/env';
import { authClient } from '@/lib/supabase/browser';
import { useReviewFocus } from '@/lib/review-focus';
import { PRODUCT_NAME } from '@contentskills/api-schema';

// Each page has a small line icon, drawn in the colour of its label.
const LINKS = [
  { href: '/', label: 'Mis videos', icon: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM10 9.5v5l4.5-2.5z' },
  { href: '/library', label: 'Biblioteca', icon: 'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z' },
  { href: '/studio', label: 'Estudio de marca', icon: 'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2zM19 17v4M17 19h4' },
  { href: '/gallery', label: 'Galería', icon: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM4 15l4.5-4.5 4 4 2.5-2.5 5 5M15 9h.01' },
  { href: '/settings', label: 'Conexión y ajustes', icon: 'M5 7h9M18 7h1M5 17h1M10 17h9M16 5v4M8 15v4' },
];

export function SidebarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM9.5 5v14" />
    </svg>
  );
}

/** The dashboard's layout: a white sidebar with the user's videos first, then the library. */
export function Shell({ children }: { children: ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  // On a wide screen the sidebar can be put away, and stays away until it is brought back.
  const [hiddenElsewhere, setHiddenElsewhere] = useLocalStorage({ key: 'cs-sidebar-hidden', defaultValue: false });
  // The review editor needs the width: there the sidebar starts put away, and that choice is remembered on its own.
  const [hiddenInReview, setHiddenInReview] = useLocalStorage({ key: 'cs-sidebar-hidden-review', defaultValue: true });
  const reviewing = useReviewFocus() !== null;
  const hidden = reviewing ? hiddenInReview : hiddenElsewhere;
  const setHidden = reviewing ? setHiddenInReview : setHiddenElsewhere;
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
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened, desktop: hidden } }}
      padding={{ base: 'md', sm: 24 }}
      styles={{
        navbar: { background: 'var(--cs-side)', border: 0, boxShadow: '1px 0 0 var(--cs-line)' },
        header: { background: 'var(--cs-page)', border: 0, boxShadow: '0 1px 0 var(--cs-line)' },
        main: { background: 'var(--cs-page)' },
      }}
    >
      <AppShell.Header hiddenFrom="sm">
        <Group h="100%" px="md" gap="sm">
          <Burger opened={opened} onClick={toggle} size="sm" aria-label="Menú" />
          <Text component={Link} href="/" fw={800} ff='"Dash Head", "Dash Text", sans-serif' lts="-0.03em" c="var(--cs-ink)" style={{ textDecoration: 'none' }} onClick={close}>
            {PRODUCT_NAME}
          </Text>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="26px 18px">
        <AppShell.Section>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Link href="/" className="cs-brand" onClick={close}>
              {PRODUCT_NAME}
            </Link>
            <Tooltip label="Ocultar el menú lateral">
              <ActionIcon variant="subtle" color="gray" visibleFrom="sm" aria-label="Ocultar el menú lateral" onClick={() => setHidden(true)}>
                <SidebarIcon />
              </ActionIcon>
            </Tooltip>
          </Group>
        </AppShell.Section>

        {/* The pages stay put; only the list of videos under them scrolls. */}
        <AppShell.Section mt={22}>
        <nav className="cs-nav" style={{ borderBottom: '1px solid var(--cs-line)', paddingBottom: 14 }}>
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} data-active={(link.href === '/' ? pathname === '/' || pathname.startsWith('/projects') : pathname.startsWith(link.href)) || undefined} onClick={close}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flex: 'none', opacity: 0.75 }}>
                  <path d={link.icon} />
                </svg>
                {link.label}
              </span>
            </Link>
          ))}
        </nav>
        </AppShell.Section>

        {/* The scrolling box is 10px wider than the text each side, so a video's highlight is as wide as a page link's. */}
        <AppShell.Section grow component={ScrollArea} scrollbars="y" mt={18} mx={-10}>
          <Stack gap={22}>
            <div className="cs-side-list">
              <h2 className="cs-side-h">Mis videos</h2>
              {projects.isPending ? null : projects.isError ? (
                <Text size="sm" c="dimmed">
                  No se pudieron cargar tus videos.{' '}
                  <Anchor component="button" type="button" size="sm" onClick={() => void projects.refetch()}>
                    Reintentar
                  </Anchor>
                </Text>
              ) : mine.length === 0 ? (
                <Text size="sm" c="dimmed">
                  Aún no tienes videos. Pídele uno a tu agente.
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
                Funcionando en esta computadora
              </Text>
            ) : (
              <>
                <Text size="xs" c="dimmed" truncate>
                  {me.data?.displayName ?? me.data?.email ?? ''}
                </Text>
                <Button variant="default" size="xs" onClick={signOut} w="fit-content">
                  Cerrar sesión
                </Button>
              </>
            )}
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        {/* In the review editor the button sits in the page's own header row, so it costs no height here. */}
        {hidden && !reviewing && (
          <Tooltip label="Mostrar el menú lateral">
            <ActionIcon variant="subtle" color="gray" visibleFrom="sm" size="sm" aria-label="Mostrar el menú lateral" onClick={() => setHidden(false)} style={{ position: 'fixed', top: 1, left: 1, zIndex: 5 }}>
              <SidebarIcon />
            </ActionIcon>
          </Tooltip>
        )}
        {/* The review editor runs edge to edge; every other page keeps a readable width. */}
        <div style={{ maxWidth: reviewing ? undefined : 1500 }}>{children}</div>
      </AppShell.Main>
    </AppShell>
  );
}
