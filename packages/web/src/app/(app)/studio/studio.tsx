'use client';

import type { StudioData } from '@contentskills/api-schema';
import { ActionIcon, Anchor, Button, Card, Code, CopyButton, Group, Menu, Select, SimpleGrid, Skeleton, Spoiler, Stack, Tabs, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { LoadError } from '@/components/query-state';
import { Swatches } from '@/components/swatches';
import { safeName, UploadButton } from '@/components/upload-button';
import { api, unwrap } from '@/lib/api';
import { handToAgent } from '@/lib/hand-to-agent';
import { brandKeys, studioQuery } from '@/lib/queries/brand';

type Tab = 'week' | 'carousels' | 'videos';
type Week = StudioData['weeks'][number];
type Post = Week['posts'][number];
type CarouselStyle = StudioData['carouselStyles']['custom'][number];
type VideoStyle = StudioData['videoStyles']['themes'][number];
const TABS: Tab[] = ['week', 'carousels', 'videos'];
/** What a user adds to the workspace by hand: where the open-source skill has them drop files into a folder. */
const ADD: { folder: string; label: string; accept: string; max: number; name?: string }[] = [
  { folder: 'references', label: 'Reference screenshots or reels', accept: 'image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm', max: 300 },
  { folder: 'raw-videos', label: 'Raw clips of you', accept: 'video/mp4,video/quicktime,video/webm', max: 300 },
  { folder: 'style/assets', label: 'Your avatar or logo', accept: 'image/png,image/jpeg,image/webp', max: 10, name: 'avatar' },
];
const tabOf = (hash: string): Tab => TABS.find((tab) => hash.replace('#', '').toLowerCase() === tab) ?? 'week';

/** A button that copies a request for the agent: the Studio's way of asking for work, as in the open-source one. */
function Ask({ request, what, children, primary, unfinished }: { request: string; what: string; children: ReactNode; primary?: boolean; /** The request is the start of a sentence the user ends. */ unfinished?: boolean }) {
  return (
    <Button
      size="compact-sm"
      variant={primary ? 'filled' : 'default'}
      rightSection={<span aria-hidden>⧉</span>}
      title={`Copies “${request}” to paste into your agent’s chat`}
      onClick={() => void handToAgent(request, what, unfinished ? 'Paste it into your agent’s chat and finish the sentence.' : undefined)}
    >
      {children}
    </Button>
  );
}

/** A carousel's slides, one at a time: arrows, dots, and the arrow keys while it has the focus. */
function Slides({ slides, label }: { slides: string[]; label: string }) {
  const [at, setAt] = useState(0);
  useEffect(() => setAt(0), [slides.length, slides[0]]);
  const index = Math.min(at, slides.length - 1);
  const step = (by: number) => setAt((index + by + slides.length) % slides.length);
  return (
    <Stack gap={8} align="center">
      <div
        className="cs-slides"
        role="group"
        aria-label={`${label}: slide ${index + 1} of ${slides.length}`}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') step(-1);
          if (event.key === 'ArrowRight') step(1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slides[index]} alt={`${label}, slide ${index + 1}`} />
      </div>
      {slides.length > 1 && (
        // The arrows sit under the slide, never on it: a slide's own words stay readable.
        <Group gap="sm" wrap="nowrap">
          <ActionIcon variant="default" radius="xl" aria-label="Previous slide" onClick={() => step(-1)}>
            ‹
          </ActionIcon>
          <Group gap={4} wrap="nowrap">
            {slides.map((_, dot) => (
              <button key={dot} type="button" className="cs-dot" data-current={dot === index || undefined} aria-label={`Slide ${dot + 1}`} onClick={() => setAt(dot)} />
            ))}
          </Group>
          <Text size="xs" c="dimmed">
            {index + 1} of {slides.length}
          </Text>
          <ActionIcon variant="default" radius="xl" aria-label="Next slide" onClick={() => step(1)}>
            ›
          </ActionIcon>
        </Group>
      )}
    </Stack>
  );
}

/** A block of copy with its own Copy button. */
function Copy({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <Group justify="space-between" mb={4}>
        <div className="cs-kicker">{title}</div>
        <CopyButton value={text}>
          {({ copied, copy }) => (
            <Button size="compact-xs" variant="default" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          )}
        </CopyButton>
      </Group>
      <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {text}
      </Text>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600}>
        {value}
      </Text>
    </div>
  );
}

const statusTone = (status: string) => (/sched|posted|live|published/i.test(status) ? 'ok' : /ready/i.test(status) ? 'wait' : 'plain');

function WeekBoard({ data, onTab }: { data: StudioData; onTab: (tab: Tab) => void }) {
  // The newest week first: it is the one being worked on.
  const weeks = [...data.weeks].reverse();
  const [weekId, setWeekId] = useState<string | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  const week: Week | undefined = weeks.find((entry) => entry.id === weekId) ?? weeks[0];
  const post: Post | undefined = week?.posts.find((entry) => entry.folder === folder) ?? week?.posts[0];

  if (!week) {
    return (
      <Card maw={640}>
        <Stack gap="xs" align="flex-start">
          <Text fw={700}>No week planned yet</Text>
          <Text size="sm" c="dimmed">
            Your agent plans a week of posts from your brand brief: a calendar, each post’s copy, the carousels and the videos. Ask it to schedule your week and it appears here as it writes.
          </Text>
          <Ask primary request="Schedule my week" what="Schedule my week">
            Schedule my week
          </Ask>
        </Stack>
      </Card>
    );
  }
  const carousels = week.posts.filter((entry) => entry.slides.length > 0).length;
  const videos = week.posts.filter((entry) => entry.video).length;
  return (
    <Stack gap="md">
      <Group gap="sm">
        <Select aria-label="Week" w={230} allowDeselect={false} value={week.id} onChange={(value) => value && (setWeekId(value), setFolder(null))} data={weeks.map((entry) => ({ value: entry.id, label: entry.label }))} />
        <Text size="sm" c="dimmed">
          {week.posts.length} post{week.posts.length === 1 ? '' : 's'} · {carousels} carousel{carousels === 1 ? '' : 's'} drawn · {videos} video{videos === 1 ? '' : 's'}
        </Text>
      </Group>
      {week.posts.length === 0 ? (
        <Text size="sm" c="dimmed">
          This week has no posts yet. Ask your agent to fill it.
        </Text>
      ) : (
        <div className="cs-board">
          <Stack gap={6}>
            {week.posts.map((entry) => (
              <button key={entry.folder} type="button" className="cs-post" data-current={entry.folder === post?.folder || undefined} onClick={() => setFolder(entry.folder)}>
                <Group justify="space-between" wrap="nowrap" gap="xs">
                  <b>{entry.dateLabel}</b>
                  <span className="cs-pill" data-tone={entry.slides.length ? 'ok' : statusTone(entry.status)}>
                    {entry.slides.length ? `${entry.slides.length} slides ✓` : entry.video ? 'Video ✓' : entry.status}
                  </span>
                </Group>
                <small>{[entry.platform, entry.format].filter(Boolean).join(' · ')}</small>
                <span>{entry.hook || entry.title}</span>
              </button>
            ))}
          </Stack>

          {post && (
            <Card>
              <Stack gap="sm" align="center">
                <Text fw={650} ta="center" style={{ overflowWrap: 'anywhere' }}>
                  {post.title}
                </Text>
                {post.slides.length > 0 ? (
                  <>
                    <Slides slides={post.slides} label={post.title} />
                    <Text size="xs" c="dimmed">
                      Drawn in your default carousel style:{' '}
                      <Anchor component="button" type="button" size="xs" onClick={() => onTab('carousels')}>
                        {data.active.carouselLabel}
                      </Anchor>
                    </Text>
                  </>
                ) : post.video ? (
                  <video src={post.video} controls playsInline preload="metadata" className="cs-clip" aria-label={post.title} />
                ) : post.tweets.length > 0 ? (
                  <Stack gap="xs" w="100%">
                    {post.tweets.map((tweet, index) => (
                      <Card key={index} p="sm" bg="var(--cs-panel-2)">
                        <Text size="xs" c="dimmed">
                          {index + 1} / {post.tweets.length}
                        </Text>
                        <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                          {tweet}
                        </Text>
                      </Card>
                    ))}
                  </Stack>
                ) : (
                  <Text size="sm" c="dimmed" ta="center" py="xl">
                    {/carousel/i.test(post.format) ? 'The slides have not been drawn yet.' : /video|reel/i.test(post.format) ? 'The video has not been made yet.' : post.hook || 'Nothing to show for this post yet.'}
                  </Text>
                )}
              </Stack>
            </Card>
          )}

          {post && (
            <Stack gap="md">
              <SimpleGrid cols={2} spacing="sm">
                <Fact label="Date" value={post.dateLabel} />
                <Fact label="Platform" value={[post.platform, post.format].filter(Boolean).join(' · ')} />
                <Fact label="Goal" value={post.goal} />
                <Fact label="Comment keyword" value={post.keyword} />
                <Fact label="Pillar" value={post.pillar} />
                <Fact label="Status" value={post.status} />
              </SimpleGrid>
              <Copy title="Spoken script" text={post.script} />
              <Copy title="Caption" text={post.caption} />
              <Group gap="xs">
                <Ask request={`Schedule ${post.dateLabel}'s post (weeks/${week.id}/${post.folder}) to Blotato`} what="Schedule this post">
                  Schedule {post.dateLabel.split(',')[0]}’s post
                </Ask>
                <Ask unfinished request={`Update weeks/${week.id}/${post.folder}/post.md: `} what="Change this post">
                  Copy a change request
                </Ask>
              </Group>
            </Stack>
          )}
        </div>
      )}
    </Stack>
  );
}

function DefaultControl({ kind, id, isDefault }: { kind: 'carousel' | 'video'; id: string; isDefault: boolean }) {
  const queryClient = useQueryClient();
  const set = useMutation({
    mutationFn: () => unwrap(api.brand.setDefault({ body: { kind, id } })),
    onSuccess: async () => {
      notifications.show({ message: kind === 'video' ? 'Set as your default. Your videos will use this style.' : 'Set as your default carousel style.' });
      await queryClient.invalidateQueries({ queryKey: brandKeys.studio });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  return isDefault ? (
    <span className="cs-pill" data-tone="ok">
      Default ✓
    </span>
  ) : (
    <Button size="compact-sm" variant="default" loading={set.isPending} onClick={() => set.mutate()}>
      Set as default
    </Button>
  );
}

function Instructions({ text }: { text: string }) {
  if (!text) return null;
  return (
    <Spoiler maxHeight={66} showLabel="Show the instructions" hideLabel="Show less" styles={{ control: { fontSize: 13 } }}>
      <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {/* Written for the agent in Markdown: shown as plain lines, without the marks. */}
        {text
          .replace(/^#{1,6}\s+/gm, '')
          .replace(/\*\*(.+?)\*\*/g, '$1')
          .replace(/`([^`]+)`/g, '$1')}
      </Text>
    </Spoiler>
  );
}

function CarouselBoard({ data }: { data: StudioData }) {
  const { custom, builtin } = data.carouselStyles;
  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <Text size="sm" c="dimmed" maw={640}>
          A carousel style is a look your agent draws every carousel in: its colours, type and layout rules. Send your agent a few screenshots you like and it saves a style from them.
        </Text>
        <Ask request="Create a carousel style from my reference screenshots" what="Add a carousel style">
          Add a style from references
        </Ask>
      </Group>
      {custom.length > 0 && (
        <SimpleGrid cols={{ base: 1, md: 2 }}>
          {custom.map((style: CarouselStyle) => (
            <Card key={style.id}>
              <Group align="flex-start" gap="lg" wrap="nowrap" style={{ flexWrap: 'wrap' }}>
                {style.slides.length > 0 && (
                  <div style={{ width: 200, flex: 'none' }}>
                    <Slides slides={style.slides} label={style.label} />
                  </div>
                )}
                <Stack gap="xs" style={{ flex: 1, minWidth: 200 }}>
                  <Group justify="space-between" wrap="nowrap" align="flex-start">
                    <div>
                      <Text fw={650}>{style.label}</Text>
                      <Code>{style.id}</Code>
                    </div>
                    <DefaultControl kind="carousel" id={style.id} isDefault={style.isDefault} />
                  </Group>
                  <Text size="sm">{style.desc}</Text>
                  <Group gap="sm">
                    <Swatches colors={style.colors} />
                    <Text size="xs" c="dimmed">
                      {[style.fonts.display, style.fonts.text].filter(Boolean).join(' · ')}
                    </Text>
                  </Group>
                  <Instructions text={style.instructions} />
                  <Group gap="xs">
                    <Ask request={`Regenerate this week’s carousels in my ${style.id} style`} what="Redraw the week">
                      Redraw this week in it
                    </Ask>
                    <Ask unfinished request={`Update my ${style.id} carousel style instructions: `} what="Change this style">
                      Copy a change request
                    </Ask>
                    <Ask request={`Create a new carousel variation based on ${style.id}`} what="Make a variation">
                      Make a variation
                    </Ask>
                  </Group>
                </Stack>
              </Group>
            </Card>
          ))}
        </SimpleGrid>
      )}
      <div>
        <div className="cs-kicker">Starter styles</div>
        <SimpleGrid cols={{ base: 1, sm: 3 }} mt="xs">
          {builtin.map((style) => (
            <Card key={style.id}>
              <Stack gap="xs">
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="xs" wrap="nowrap">
                    <Swatches colors={{ accent: style.accent }} />
                    <Text fw={650}>{style.label}</Text>
                  </Group>
                  <DefaultControl kind="carousel" id={style.id} isDefault={style.isDefault} />
                </Group>
                <Group gap="xs">
                  <Ask request={`Regenerate this week’s carousels in ${style.id}`} what="Redraw the week">
                    Redraw this week in it
                  </Ask>
                </Group>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      </div>
    </Stack>
  );
}

function VideoCard({ style }: { style: VideoStyle }) {
  const picture = style.thumbUrl ?? style.previewImage ?? null;
  return (
    <Card p={0} style={{ overflow: 'hidden' }}>
      {style.previewVideo ? (
        <video src={style.previewVideo} muted loop playsInline preload="metadata" className="cs-thumb" onMouseEnter={(event) => void event.currentTarget.play().catch(() => undefined)} onMouseLeave={(event) => event.currentTarget.pause()} />
      ) : picture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} alt="" loading="lazy" className="cs-thumb" />
      ) : (
        <div className="cs-thumb" style={{ background: style.colors.paper }} />
      )}
      <Stack gap="xs" p="md">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <div style={{ minWidth: 0 }}>
            <Text fw={650} truncate>
              {style.label}
            </Text>
            {style.isCustomized && (
              <Text size="xs" c="dimmed">
                With your brand’s changes
              </Text>
            )}
          </div>
          <DefaultControl kind="video" id={style.id} isDefault={style.isDefault} />
        </Group>
        <Text size="sm" c="dimmed" lineClamp={3}>
          {style.desc}
        </Text>
        <Group gap="sm">
          <Swatches colors={style.colors} />
          <Text size="xs" c="dimmed">
            {[style.fonts.display, style.fonts.text].filter(Boolean).join(' · ')}
          </Text>
        </Group>
        <Group gap="xs">
          <Anchor component={Link} href={`/library/${style.baseTheme}`} size="sm">
            See it in the library
          </Anchor>
        </Group>
      </Stack>
    </Card>
  );
}

function VideoBoard({ data }: { data: StudioData }) {
  const { custom, themes } = data.videoStyles;
  const active = custom.find((style) => style.isDefault) ?? themes.find((style) => style.isDefault) ?? themes[0];
  return (
    <Stack gap="lg">
      {active && (
        <Card>
          <Stack gap="sm">
            <div className="cs-kicker">Your default video style</div>
            <Group align="flex-start" gap="lg" wrap="nowrap" style={{ flexWrap: 'wrap' }}>
              {(active.thumbUrl ?? active.previewImage) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={(active.thumbUrl ?? active.previewImage)!} alt="" style={{ width: 150, aspectRatio: '9 / 16', objectFit: 'cover', borderRadius: 12, flex: 'none' }} />
              )}
              <Stack gap="xs" style={{ flex: 1, minWidth: 240 }}>
                <Title order={3}>{active.label}</Title>
                <Text size="sm">{active.desc}</Text>
                <Group gap="sm">
                  <Swatches colors={active.colors} />
                  <Text size="xs" c="dimmed">
                    {[active.fonts.display, active.fonts.text].filter(Boolean).join(' · ')}
                  </Text>
                </Group>
                <Instructions text={active.instructions} />
                <Group gap="xs">
                  <Ask request={`Edit my raw clip using my ${active.id} video style`} what="Edit a clip">
                    Edit a clip in this style
                  </Ask>
                  <Ask unfinished request={`Customize my ${active.id} video style instructions: `} what="Change this style">
                    Copy a change request
                  </Ask>
                  <Anchor component={Link} href={`/library/${active.baseTheme}`} size="sm">
                    See its pieces and effects
                  </Anchor>
                </Group>
              </Stack>
            </Group>
          </Stack>
        </Card>
      )}
      <Group justify="space-between" align="flex-start">
        <div className="cs-kicker">Your own video styles</div>
        <Ask request="Clone the video style from my reference reel and save it as a video style" what="Add a video style">
          Add a style from a reference reel
        </Ask>
      </Group>
      {custom.length === 0 ? (
        <Text size="sm" c="dimmed">
          None yet. Send your agent a reel you like and it measures its pacing, captions and colours into a style of your own.
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }}>
          {custom.map((style) => (
            <VideoCard key={style.id} style={style} />
          ))}
        </SimpleGrid>
      )}
      <div>
        <div className="cs-kicker">Themes</div>
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} mt="xs">
          {themes.map((style) => (
            <VideoCard key={style.id} style={style} />
          ))}
        </SimpleGrid>
      </div>
    </Stack>
  );
}

/**
 * The Brand Studio of the open-source personal-brand-os skill, in this app: the week of posts the agent
 * planned, the carousel styles and the video styles. The agent writes; this page shows, lets the user choose
 * defaults, and hands requests back to the agent.
 */
export function Studio() {
  const studio = useQuery(studioQuery);
  // The board to open on comes with the link the agent gives ("…/studio#carousels").
  const [tab, setTabState] = useState<Tab>('week');
  useEffect(() => {
    const read = () => setTabState(tabOf(globalThis.location.hash));
    read();
    globalThis.addEventListener('hashchange', read);
    return () => globalThis.removeEventListener('hashchange', read);
  }, []);
  const setTab = (next: Tab) => {
    setTabState(next);
    globalThis.history.replaceState(null, '', `#${next}`);
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>Brand Studio</Title>
          {studio.data ? (
            <Group gap="xs" mt={4}>
              {studio.data.brand.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={studio.data.brand.avatar} alt="" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
              )}
              <Text c="dimmed">
                {studio.data.brand.displayName} · {studio.data.brand.handle}
              </Text>
            </Group>
          ) : (
            <Text c="dimmed">Your week of posts, carousel styles and video styles.</Text>
          )}
        </div>
        <Group gap="xs">
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <Button variant="default">Add files</Button>
            </Menu.Target>
            <Menu.Dropdown p="sm">
              <Stack gap="xs" maw={260}>
                <Text size="xs" c="dimmed">
                  For your agent to work from. Tell it what you added.
                </Text>
                {ADD.map(({ folder, label, accept, max, name }) => (
                  <UploadButton
                    key={folder}
                    accept={accept}
                    maxMegabytes={max}
                    fullWidth
                    begin={async (file) => {
                      const { file: record, upload } = await unwrap(api.brand.createUpload({ body: { path: `${folder}/${name ? `${name}.${safeName(file.name).split('.').pop()}` : safeName(file.name)}` } }));
                      return { id: record.id, upload };
                    }}
                    confirm={(id) => unwrap(api.brand.completeUpload({ params: { id } }))}
                    onDone={() => void studio.refetch()}
                  >
                    {label}
                  </UploadButton>
                ))}
              </Stack>
            </Menu.Dropdown>
          </Menu>
          <Button variant="default" loading={studio.isRefetching} onClick={() => void studio.refetch()}>
            Refresh
          </Button>
          <Button rightSection={<span aria-hidden>⧉</span>} onClick={() => void handToAgent('Schedule my week', 'Schedule my week')}>
            Schedule my week
          </Button>
        </Group>
      </Group>
      <Text size="xs" c="dimmed" mt={-12}>
        Buttons marked ⧉ copy a request: paste it into your agent’s chat.
      </Text>

      {studio.isPending ? (
        <Skeleton h={420} />
      ) : studio.isError ? (
        <LoadError title="Could not load your Brand Studio" error={studio.error} onRetry={() => studio.refetch()} />
      ) : (
        <Tabs value={tab} onChange={(value) => value && setTab(value as Tab)} keepMounted={false}>
          <Tabs.List mb="lg">
            <Tabs.Tab value="week" rightSection={<Text size="xs" className="cs-tab-count">{studio.data.weeks.at(-1)?.posts.length ?? 0}</Text>}>
              Weekly board
            </Tabs.Tab>
            <Tabs.Tab value="carousels" rightSection={<Text size="xs" className="cs-tab-count">{studio.data.carouselStyles.custom.length + studio.data.carouselStyles.builtin.length}</Text>}>
              Carousel styles
            </Tabs.Tab>
            <Tabs.Tab value="videos" rightSection={<Text size="xs" className="cs-tab-count">{studio.data.videoStyles.custom.length + studio.data.videoStyles.themes.length}</Text>}>
              Video styles
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="week">
            <WeekBoard data={studio.data} onTab={setTab} />
          </Tabs.Panel>
          <Tabs.Panel value="carousels">
            <CarouselBoard data={studio.data} />
          </Tabs.Panel>
          <Tabs.Panel value="videos">
            <VideoBoard data={studio.data} />
          </Tabs.Panel>
        </Tabs>
      )}
    </Stack>
  );
}
