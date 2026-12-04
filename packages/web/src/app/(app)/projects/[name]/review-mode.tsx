'use client';

import type { Mark, Project } from '@contentskills/api-schema';
import { ActionIcon, Anchor, Button, Card, Group, Modal, SegmentedControl, Select, Skeleton, Slider, Stack, Text, Textarea } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { allNotesRequest, handToAgent, noteRequest } from './agent-request';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, unwrap } from '@/lib/api';
import { clock } from '@/lib/clock';
import { projectKeys } from '@/lib/queries/projects';
import { marksQuery, NoteCard } from './notes';
import { jobWords, useJobs } from './use-jobs';

const KINDS: { value: Mark['kind']; label: string }[] = [
  { value: 'change', label: 'Change' },
  { value: 'cut', label: 'Remove this part' },
  { value: 'keep', label: 'Keep this' },
  { value: 'question', label: 'Question' },
];

const ROWS_KEY = 'cs-review-rows';
const TICK_STEPS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
const overlaps = (item: { start: number; end: number }, span: { start: number; end: number }) => item.start < span.end - 0.01 && item.end > span.start + 0.01;

/** Puts items that overlap in time on rows of their own, as the open-source timeline does. */
function stack<T extends { start: number; end: number }>(items: T[], most = 4): { rows: number; placed: (T & { row: number })[] } {
  const ends: number[] = [];
  const placed = [...items]
    .sort((a, b) => a.start - b.start)
    .map((item) => {
      let row = ends.findIndex((end) => end <= item.start + 0.01);
      if (row < 0) row = ends.length < most ? ends.length : ends.indexOf(Math.min(...ends));
      ends[row] = item.end;
      return { ...item, row };
    });
  return { rows: Math.max(1, ends.length), placed };
}

/** One row of the timeline: a name in the gutter, then the track, which is as wide as the zoom makes it. */
function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="cs-row">
      <b>{label}</b>
      {children}
    </div>
  );
}

/**
 * The review page for a finished video: watch it, pause on a moment and say what
 * should change there, trim a stretch away, and mark it finished when it is right.
 */
export function ReviewMode({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const jobs = useJobs(project.name);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [note, setNote] = useState('');
  const [kind, setKind] = useState<Mark['kind']>('change');
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const [filter, setFilter] = useState<'todo' | 'all'>('todo');
  // Cuts marked but not yet made: several can be marked across the video and made in one go, as on the open-source page.
  const [cuts, setCuts] = useState<{ start: number; end: number }[]>([]);
  const [confirmingTrim, trimModal] = useDisclosure(false);
  const [confirmingFinish, finishModal] = useDisclosure(false);
  /** Which video is on screen: the latest, or an earlier version kept beside it. */
  const [version, setVersion] = useState('latest');
  const [zoom, setZoom] = useState(1);
  // "Fix now" hands the note being saved to the agent straight away. The ref is what the save reads (it is set in the
  // same click that submits the form); the state only draws the button.
  const fixNow = useRef(false);
  const [fixing, setFixingState] = useState(false);
  const setFixing = (next: boolean) => {
    fixNow.current = next;
    setFixingState(next);
  };
  const noteBox = useRef<HTMLTextAreaElement>(null);

  const marks = useQuery(marksQuery(project.name));
  const files = useQuery({
    queryKey: ['projects', 'one', project.name, 'video', jobs.latest('make')?.id, jobs.latest('patch')?.id, jobs.latest('trim')?.id, jobs.latest('undo')?.id],
    queryFn: async () => (await unwrap(api.files.list({ params: { name: project.name }, query: { prefix: 'out/' } }))).files,
    staleTime: 20 * 60 * 1000,
  });
  const versions = useMemo(
    () =>
      (files.data ?? [])
        .filter((file) => /^out\/cut-v\d+\.mp4$/.test(file.path) && file.url)
        .sort((a, b) => Number(b.path.match(/\d+/)?.[0]) - Number(a.path.match(/\d+/)?.[0])),
    [files.data],
  );
  const earlier = version === 'latest' ? null : (versions.find((file) => file.path === version) ?? null);
  const source = earlier ?? (project.finishedAt ? files.data?.find((file) => file.path === 'out/final.mp4') : null) ?? files.data?.find((file) => file.path === 'out/cut.mp4');
  const sheet = files.data?.find((file) => file.path === 'out/qa.png');

  const [rows, setRowsState] = useState(false);
  // "Show graphics, captions and sound" is remembered between visits, as on the open-source page.
  useEffect(() => setRowsState(globalThis.localStorage?.getItem(ROWS_KEY) === '1'), []);
  const setRows = (next: boolean) => {
    setRowsState(next);
    globalThis.localStorage?.setItem(ROWS_KEY, next ? '1' : '0');
  };
  const [shots, setShots] = useState<{ path: string; preview: string }[]>([]);
  const drag = useRef<number | null>(null);
  const [speed, setSpeed] = useState('1');
  const [loop, setLoop] = useState(false);
  const history = useQuery({
    queryKey: ['projects', 'one', project.name, 'history', jobs.latest('patch')?.id, jobs.latest('trim')?.id, jobs.latest('undo')?.id],
    queryFn: () => unwrap(api.projects.history({ params: { name: project.name } })),
    enabled: project.kind === 'footage',
  });
  const fps = Number((project.storyboard as { fps?: unknown }).fps) || 30;

  useEffect(() => {
    if (video.current) video.current.playbackRate = Number(speed);
  }, [speed, files.data]);

  const duration = project.duration ?? 0;
  const section = project.sections.find((candidate) => time >= candidate.start - 0.001 && time < candidate.end) ?? project.sections.at(-1) ?? null;
  const span = range ?? (section ? { start: section.start, end: section.end } : { start: 0, end: Math.max(1, duration) });
  const seek = (seconds: number) => {
    if (video.current) video.current.currentTime = seconds;
    setTime(seconds);
  };

  // The open-source review page's keys: space plays, the arrows step a frame (with shift, a second),
  // up and down move between scenes while the focus is on the timeline (elsewhere they scroll the page), M writes a
  // note, L loops, Esc clears the range. A key pressed on a button, a link, a slider, a tab or a menu item is that control's.
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  keys.current = (event) => {
    const target = event.target as HTMLElement | null;
    const typing = Boolean(target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable));
    if (event.key === 'Escape') {
      setRange(null);
      if (typing) target?.blur();
      return;
    }
    if (!video.current || typing || event.metaKey || event.ctrlKey || event.altKey) return;
    const at = video.current.currentTime;
    const index = project.sections.findIndex((candidate) => at >= candidate.start - 0.001 && at < candidate.end);
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!target?.closest('.cs-zoom')) return;
      const next = project.sections[Math.max(0, Math.min(project.sections.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))];
      if (!next) return;
      event.preventDefault();
      setRange(null);
      seek(next.start);
      return;
    }
    if (target?.closest('button, a, [role="slider"], [role="tab"], [role="menuitem"]')) return;
    if (event.key === ' ') {
      event.preventDefault();
      void (video.current.paused ? video.current.play() : video.current.pause());
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      video.current.pause();
      seek(Math.max(0, at + (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 1 : 1 / fps)));
    } else if (event.key === 'm' || event.key === 'M') {
      event.preventDefault();
      video.current.pause();
      noteBox.current?.focus();
    } else if (event.key === 'l' || event.key === 'L') {
      setLoop((current) => !current);
    }
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, []);

  const add = useMutation({
    mutationFn: () => unwrap(api.marks.add({ params: { name: project.name }, body: { note, kind, stage: 'video', section: section?.id ?? '', start: span.start, end: span.end, shots: shots.map((shot) => shot.path) } })),
    onSuccess: async (mark) => {
      setNote('');
      setRange(null);
      setShots([]);
      if (fixNow.current) await handToAgent(noteRequest(project.name, mark, project.kind === 'footage'), 'Fix now');
      else notifications.show({ message: 'Noted. Your agent will pick it up with your other notes.' });
      setFixing(false);
      await queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey });
    },
    onError: (error) => {
      setFixing(false);
      notifications.show({ color: 'red', message: error.message });
    },
  });
  const setFinal = useMutation({
    mutationFn: (finished: boolean) => unwrap(finished ? api.projects.finish({ params: { name: project.name }, body: earlier ? { file: earlier.path } : {} }) : api.projects.reopen({ params: { name: project.name } })),
    onSuccess: (next) => {
      queryClient.setQueryData(projectKeys.one(project.name), next);
      notifications.show({ message: next.finishedAt ? 'Finished. This version is kept as it is.' : 'Reopened.' });
      setVersion('latest');
      void files.refetch();
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  // A picture of the moment the user means, taken from the video as it plays and kept with the note.
  const snap = useMutation({
    mutationFn: async () => {
      const element = video.current;
      if (!element || !element.videoWidth) throw new Error('Play the video first.');
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(element.videoWidth / 2);
      canvas.height = Math.round(element.videoHeight / 2);
      canvas.getContext('2d')?.drawImage(element, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
      if (!blob) throw new Error('The picture could not be taken.');
      const path = `review-shots/${time.toFixed(2)}s-${Date.now()}.jpg`;
      const { file, upload } = await unwrap(api.files.createUpload({ params: { name: project.name }, body: { path, contentType: 'image/jpeg' } }));
      const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: blob });
      if (!sent.ok) throw new Error('The picture could not be saved. Try again.');
      await unwrap(api.files.completeUpload({ params: { name: project.name, id: file.id } }));
      return { path, preview: URL.createObjectURL(blob) };
    },
    onSuccess: (shot) => setShots((current) => [...current, shot].slice(-8)),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  /** Where on the timeline a pointer is, in seconds. */
  const timeAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(duration, ((event.clientX - box.left) / box.width) * duration));
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    if (note.trim() && span.end > span.start) add.mutate();
  }
  const markCut = (start: number, end: number) =>
    setCuts((current) => {
      // Cuts that touch become one.
      const all = [...current, { start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100 }].sort((a, b) => a.start - b.start);
      const merged: { start: number; end: number }[] = [];
      for (const cut of all) {
        const last = merged.at(-1);
        if (last && cut.start <= last.end + 0.02) last.end = Math.max(last.end, cut.end);
        else merged.push({ ...cut });
      }
      return merged.slice(0, 20);
    });
  const cutSeconds = cuts.reduce((sum, cut) => sum + (cut.end - cut.start), 0);
  // Stills of each section, when the scenes have been drawn: the timeline shows them behind the names.
  const thumbOf = (index: number, id: string) => files.data?.find((file) => file.path === `out/review/${String(index + 1).padStart(2, '0')}-${id}.jpg`)?.url ?? null;
  // What is happening to one section: being re-made now, or its last change failed.
  const stateOf = (id: string): 'working' | 'failed' | null => {
    if (jobs.active?.section === id) return 'working';
    const last = jobs.list.find((job) => job.section === id && (job.kind === 'patch' || job.kind === 'preview'));
    return last?.status === 'failed' && last.kind === 'patch' ? 'failed' : null;
  };

  const videoMarks = (marks.data ?? []).filter((mark) => mark.stage === 'video');
  const open = videoMarks.filter((mark) => mark.status !== 'done' && mark.kind !== 'keep');
  // In the order they come in the video, as on the open-source page.
  const shown = videoMarks.filter((mark) => filter === 'all' || mark.status !== 'done').sort((a, b) => a.start - b.start);
  // What the selection holds: the words spoken there, and what is on screen.
  const lane = (id: string) => project.lanes.find((entry) => entry.id === id)?.items.filter((item) => overlaps(item, span)) ?? [];
  const said = lane('words').map((item) => item.label).join(' ');
  const onScreen = [...new Set([...lane('graphics'), ...lane('layouts'), ...lane('effects'), ...lane('transitions')].map((item) => item.label))];
  const tick = TICK_STEPS.find((step) => duration / step <= 12 * zoom) ?? 600;
  const pct = (seconds: number) => `${(seconds / duration) * 100}%`;
  const canTrim = project.kind === 'footage' && !project.finishedAt && !jobs.busy && section !== null && !earlier;

  return (
    <Stack gap="lg">
      {jobs.active && (
        <Card>
          <Stack gap={8}>
            <Text fw={600}>{jobWords(jobs.active)}</Text>
            <div className="cs-progress">
              <i />
            </div>
            <Text size="xs" c="dimmed">
              This can take a few minutes. You can leave this page; it keeps going.
            </Text>
          </Stack>
        </Card>
      )}

      <Group justify="flex-end">
        {versions.length > 0 && !project.finishedAt && (
          <Select
            aria-label="Which version to watch"
            size="xs"
            w={190}
            allowDeselect={false}
            value={version}
            onChange={(value) => value && setVersion(value)}
            data={[{ value: 'latest', label: 'Watching: latest' }, ...versions.map((file) => ({ value: file.path, label: `Earlier: version ${file.path.match(/\d+/)?.[0]}` }))]}
          />
        )}
        {!project.finishedAt && open.length > 0 && (
          <Button size="compact-md" variant="default" rightSection={<span aria-hidden>⧉</span>} title="Ask your agent to apply all your open notes and make a new version. The current video is kept." onClick={() => void handToAgent(allNotesRequest(project.name), 'Make a new version')}>
            Make a new version · {open.length} note{open.length === 1 ? '' : 's'}
          </Button>
        )}
        <Button
          size="compact-md"
          variant={project.finishedAt ? 'default' : 'filled'}
          loading={setFinal.isPending}
          title={project.finishedAt ? undefined : 'Marks this version as the finished one. You can reopen it.'}
          onClick={() => (project.finishedAt ? setFinal.mutate(false) : open.length > 0 || earlier ? finishModal.open() : setFinal.mutate(true))}
        >
          {project.finishedAt ? 'Reopen video' : 'Finish video ✓'}
        </Button>
      </Group>

      <Group align="flex-start" gap={32} style={{ flexWrap: 'wrap' }}>
        <Stack gap="sm" w={{ base: '100%', sm: 300 }} style={{ flex: 'none' }}>
          <div className="cs-phone">
            {files.isPending ? (
              <Skeleton h="100%" />
            ) : source?.url ? (
              <video
                ref={video}
                key={source.path}
                src={source.url}
                crossOrigin="anonymous"
                controls
                playsInline
                loop={loop && !range}
                preload="metadata"
                aria-label="The video"
                onTimeUpdate={(event) => {
                  const at = event.currentTarget.currentTime;
                  // With a range marked, Loop plays that range over.
                  if (loop && range && (at >= range.end || at < range.start - 0.05)) event.currentTarget.currentTime = range.start;
                  // A stretch marked to be cut is skipped, so the video plays as it will be.
                  const skipped = cuts.find((cut) => at >= cut.start && at < cut.end - 0.03);
                  if (skipped && !event.currentTarget.paused) event.currentTarget.currentTime = skipped.end;
                  setTime(at);
                }}
              />
            ) : (
              <Stack align="center" justify="center" h="100%" p="lg" gap="xs" style={{ position: 'absolute', inset: 0 }}>
                <Text c="var(--cs-on-stage)" size="sm" ta="center">
                  {files.isError ? 'The video could not be loaded.' : 'The video could not be found. Make it again from the storyboard.'}
                </Text>
                {files.isError && (
                  <Button size="compact-sm" variant="default" onClick={() => void files.refetch()}>
                    Try again
                  </Button>
                )}
              </Stack>
            )}
          </div>
          <Group gap={6}>
            <Button size="compact-sm" variant="default" aria-label="Back one frame" title="Back one frame (←)" onClick={() => seek(Math.max(0, time - 1 / fps))}>
              ◂
            </Button>
            <Button size="compact-sm" variant="default" aria-label="Forward one frame" title="Forward one frame (→)" onClick={() => seek(time + 1 / fps)}>
              ▸
            </Button>
            <Button size="compact-sm" variant="default" aria-pressed={loop} title={range ? 'Play the marked range over and over' : 'Play the video over and over'} onClick={() => setLoop(!loop)}>
              {range ? 'Loop range' : 'Loop'}
            </Button>
            <Select aria-label="Playback speed" size="xs" w={76} allowDeselect={false} value={speed} onChange={(value) => value && setSpeed(value)} data={['0.25', '0.5', '1', '1.5', '2'].map((value) => ({ value, label: `${value}×` }))} />
          </Group>
          <Text className="cs-count" size="xs">
            {clock(time)} / {clock(duration)}
            {earlier && ' · an earlier version'}
          </Text>
          <Group gap="md">
            {source?.url && (
              <Anchor href={source.url} download={`${(project.title ?? project.name).replace(/[^\w .-]+/g, '').trim() || project.name}.mp4`} size="sm">
                Download
              </Anchor>
            )}
            {sheet?.url && (
              <Anchor href={sheet.url} target="_blank" rel="noreferrer" size="sm" title="A sheet of frames with what the check found">
                Quality check picture
              </Anchor>
            )}
          </Group>
        </Stack>

        <Stack gap="lg" style={{ flex: 1, minWidth: 280 }} maw={720}>
          <Card>
            <form onSubmit={submit}>
              <Stack gap="sm">
                <Group justify="space-between" align="flex-start">
                  <div>
                    <div className="cs-kicker">New note</div>
                    <Text fw={650} fz={20} mt={4}>
                      {range ? 'Your range' : (section?.title ?? 'The whole video')}
                    </Text>
                    <Text className="cs-count">
                      {clock(span.start)} – {clock(span.end)}
                    </Text>
                  </div>
                  <Group gap={6}>
                    <Button size="compact-sm" variant="default" onClick={() => setRange({ start: Math.min(time, span.end - 0.1), end: range?.end ?? span.end })}>
                      Start here
                    </Button>
                    <Button size="compact-sm" variant="default" onClick={() => setRange({ start: range?.start ?? span.start, end: Math.max(time, span.start + 0.1) })}>
                      End here
                    </Button>
                    {range && (
                      <Button size="compact-sm" variant="subtle" color="gray" onClick={() => setRange(null)}>
                        Whole scene
                      </Button>
                    )}
                  </Group>
                </Group>
                {(said || onScreen.length > 0) && (
                  <Stack gap={2}>
                    {said && (
                      <Text size="sm" c="dimmed" lineClamp={3}>
                        <b>What was said:</b> {said}
                      </Text>
                    )}
                    {onScreen.length > 0 && (
                      <Text size="sm" c="dimmed" lineClamp={2}>
                        <b>On screen:</b> {onScreen.join(' · ')}
                      </Text>
                    )}
                  </Stack>
                )}
                <Textarea ref={noteBox} aria-label="What should change?" placeholder="What should change? e.g. make this chart bigger" autosize minRows={2} maxLength={2000} value={note} onChange={(event) => setNote(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    // ⌘↵ = Fix now, as in the open-source editor.
                    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && note.trim() && kind !== 'keep') {
                      event.preventDefault();
                      setFixing(true);
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                {shots.length > 0 && (
                  <Group gap={8}>
                    {shots.map((shot) => (
                      <div key={shot.path} style={{ position: 'relative' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={shot.preview} alt="Screenshot attached to this note" style={{ height: 64, borderRadius: 8, border: '1px solid var(--cs-line)', display: 'block' }} />
                        <ActionIcon size="sm" radius="xl" variant="filled" color="dark" aria-label="Remove this screenshot" style={{ position: 'absolute', top: -6, right: -6 }} onClick={() => setShots((current) => current.filter((entry) => entry.path !== shot.path))}>
                          ×
                        </ActionIcon>
                      </div>
                    ))}
                  </Group>
                )}
                <Group align="flex-end">
                  <Select label="This note is" data={KINDS} value={kind} onChange={(value) => value && setKind(value as Mark['kind'])} allowDeselect={false} w={170} />
                  {kind !== 'keep' && (
                    <Button
                      type="submit"
                      variant="default"
                      rightSection={<span aria-hidden>⧉</span>}
                      loading={add.isPending && fixing}
                      disabled={!note.trim()}
                      title="⌘↵ · Save the note and hand it to your agent now, to change just this part. Keep reviewing meanwhile."
                      onClick={() => setFixing(true)}
                    >
                      Fix now
                    </Button>
                  )}
                  <Button type="submit" variant="default" loading={add.isPending && !fixing} disabled={!note.trim()} onClick={() => setFixing(false)} title="Save the note to the to-do list without changing the video yet.">
                    Add note
                  </Button>
                  <Button variant="default" loading={snap.isPending} disabled={!source?.url || shots.length >= 8} onClick={() => snap.mutate()}>
                    Add screenshot
                  </Button>
                </Group>
                <Text size="xs" c="dimmed">
                  Buttons marked ⧉ copy a request: paste it into your agent’s chat.
                </Text>
              </Stack>
            </form>
          </Card>

          <div>
            <Group justify="space-between" mb="xs">
              <div className="cs-kicker">Notes</div>
              <SegmentedControl
                size="xs"
                value={filter}
                onChange={(value) => setFilter(value as 'todo' | 'all')}
                data={[
                  { value: 'todo', label: 'To do' },
                  { value: 'all', label: 'All' },
                ]}
              />
            </Group>
            {marks.isPending ? (
              <Skeleton h={80} />
            ) : marks.isError ? (
              <Group gap="sm">
                <Text size="sm" c="red">
                  Your notes could not be loaded.
                </Text>
                <Button size="compact-sm" variant="default" onClick={() => void marks.refetch()}>
                  Try again
                </Button>
              </Group>
            ) : shown.length === 0 ? (
              <Text size="sm" c="dimmed">
                {filter === 'todo' ? 'Nothing to do. Pause on a moment and type what should change.' : 'No notes yet.'}
              </Text>
            ) : (
              <Stack gap="sm">
                {shown.map((mark) => (
                  <NoteCard key={mark.id} project={project.name} mark={mark} footage={project.kind === 'footage'} onJump={seek} />
                ))}
              </Stack>
            )}
          </div>
        </Stack>
      </Group>

      {project.sections.length > 0 && duration > 0 && (
        <div>
          <Group justify="space-between" mb="xs">
            <div className="cs-kicker">Timeline</div>
            <Group gap={6}>
              <Text size="xs" c="dimmed">
                Zoom
              </Text>
              <Slider aria-label="Zoom the timeline" w={110} size="sm" min={1} max={8} step={0.5} value={zoom} onChange={setZoom} label={(value) => `${value}×`} />
              {project.lanes.length > 0 && (
                <Button size="compact-sm" variant="default" aria-pressed={rows} onClick={() => setRows(!rows)}>
                  {rows ? 'Hide the detail' : 'Show graphics, captions and sound'}
                </Button>
              )}
              {project.kind === 'footage' && (
                <>
                  <Button size="compact-sm" variant="default" disabled={!canTrim || time - (section?.start ?? 0) < 0.1} onClick={() => section && markCut(section.start, time)}>
                    ✂ Cut from scene start to here
                  </Button>
                  <Button size="compact-sm" variant="default" disabled={!canTrim || (section?.end ?? 0) - time < 0.1} onClick={() => section && markCut(time, section.end)}>
                    ✂ Cut from here to scene end
                  </Button>
                </>
              )}
            </Group>
          </Group>
          <div className="cs-zoom">
            <div style={{ width: `${zoom * 100}%` }}>
              <Row>
                <div
                  className="cs-ruler"
                  role="slider"
                  tabIndex={0}
                  aria-label="Timeline: drag to mark a range for a note, arrow keys to move"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(time)}
                  aria-valuetext={clock(time)}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                    event.preventDefault();
                    event.stopPropagation();
                    seek(Math.max(0, Math.min(duration, time + (event.key === 'ArrowRight' ? 1 : -1))));
                  }}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = timeAt(event);
                    seek(drag.current);
                  }}
                  onPointerMove={(event) => {
                    if (drag.current === null) return;
                    const at = timeAt(event);
                    if (Math.abs(at - drag.current) > 0.15) setRange({ start: Math.min(at, drag.current), end: Math.max(at, drag.current) });
                  }}
                  onPointerUp={() => (drag.current = null)}
                >
                  {Array.from({ length: Math.floor(duration / tick) + 1 }, (_, index) => index * tick).map((at) => (
                    <em key={at} style={{ left: pct(at) }}>
                      {clock(at).replace(/\.0$/, '')}
                    </em>
                  ))}
                  {range && <i style={{ left: pct(range.start), width: pct(range.end - range.start) }} />}
                  {cuts.map((cut) => (
                    <s key={cut.start} style={{ left: pct(cut.start), width: pct(cut.end - cut.start) }} />
                  ))}
                  <div className="cs-playhead" style={{ left: pct(Math.min(duration, time)) }} />
                </div>
              </Row>
              {videoMarks.length > 0 && (
                <Row label="Notes">
                  <div className="cs-marks">
                    {videoMarks.map((mark) => (
                      <button
                        key={mark.id}
                        type="button"
                        data-done={mark.status === 'done' || undefined}
                        aria-label={`${mark.note} (${mark.status === 'done' ? 'done' : 'open'})`}
                        title={`${mark.note} (${clock(mark.start)} – ${clock(mark.end)})`}
                        style={{ left: pct(mark.start), width: `max(6px, ${pct(Math.max(0, mark.end - mark.start))})` }}
                        onClick={() => {
                          setRange({ start: mark.start, end: mark.end });
                          seek(mark.start);
                        }}
                      />
                    ))}
                  </div>
                </Row>
              )}
              <Row>
                <div className="cs-timeline">
                  {project.sections.map((entry) => {
                    const waiting = open.filter((mark) => mark.section === entry.id).length;
                    const thumb = thumbOf(project.sections.indexOf(entry), entry.id);
                    const state = stateOf(entry.id);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        style={{ flex: `${Math.max(0.01, entry.end - entry.start)} 0 0` }}
                        data-current={entry.id === section?.id || undefined}
                        data-state={state ?? undefined}
                        onClick={() => {
                          setRange(null);
                          seek(entry.start);
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {thumb && <img src={thumb} alt="" loading="lazy" />}
                        {entry.job && <span>{state === 'working' ? 'Rendering…' : state === 'failed' ? 'Failed' : entry.job}</span>}
                        {!entry.job && state && <span>{state === 'working' ? 'Rendering…' : 'Failed'}</span>}
                        <b>{entry.title}</b>
                        {waiting > 0 && <u title={`${waiting} open note${waiting === 1 ? '' : 's'} on this scene`}>{waiting}</u>}
                      </button>
                    );
                  })}
                  <div className="cs-playhead" style={{ left: pct(Math.min(duration, time)) }} />
                </div>
              </Row>
              {rows &&
                project.lanes.map((entry) => {
                  const { rows: height, placed } = stack(entry.items);
                  return (
                    <Row key={entry.id} label={entry.label}>
                      <div className="cs-lane" style={{ height: height * 22 + 2 }}>
                        {placed.map((item, index) => (
                          <button
                            key={index}
                            type="button"
                            title={`${item.label}${item.detail ? ` · ${item.detail}` : ''} (${clock(item.start)} – ${clock(item.end)}) · double-click to mark it`}
                            style={{ left: pct(item.start), width: `max(3px, ${pct(item.end - item.start)})`, top: 2 + item.row * 22 }}
                            onClick={() => seek(item.start)}
                            onDoubleClick={() => setRange({ start: item.start, end: Math.max(item.end, item.start + 0.1) })}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </Row>
                  );
                })}
            </div>
          </div>
          {cuts.length > 0 && (
            <Group gap="xs" mt={8}>
              <Text size="sm">
                {cuts.length} cut{cuts.length === 1 ? '' : 's'} marked ({cutSeconds.toFixed(1)} s). The video plays without them.
              </Text>
              <Button size="compact-sm" disabled={jobs.busy} onClick={trimModal.open}>
                Make the cut{cuts.length === 1 ? '' : 's'}
              </Button>
              <Button size="compact-sm" variant="default" onClick={() => setCuts([])}>
                Clear
              </Button>
            </Group>
          )}
          <Text size="xs" c="dimmed" mt={6} visibleFrom="sm">
            Drag on the ruler to mark a range · Space play · ← → one frame (Shift: one second) · ↑ ↓ scenes (on the timeline) · M note · L loop · Esc clear
          </Text>
        </div>
      )}

      {project.kind === 'footage' && history.data && (history.data.changes.length > 0 || history.data.versions.length > 0) && (
        <Card>
          <Stack gap="sm">
            <div className="cs-kicker">Changes made</div>
            {history.data.changes.map((change, index) => (
              <Group key={change.id} justify="space-between" wrap="nowrap">
                <Text size="sm" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <b>{change.section}</b> {change.label && `· ${change.label}`}{' '}
                  <Text span size="xs" c="dimmed">
                    {clock(change.start)} – {clock(change.end)}
                  </Text>
                </Text>
                <Button size="compact-sm" variant="default" disabled={jobs.busy || Boolean(project.finishedAt)} onClick={() => jobs.start.mutate({ kind: 'undo', change: index === 0 ? 'last' : change.id })}>
                  Undo
                </Button>
              </Group>
            ))}
            {versions.length > 0 && (
              <Text size="sm" c="dimmed">
                {versions.length} earlier version{versions.length === 1 ? ' is' : 's are'} kept. Choose one under “Watching” at the top to see it again.
              </Text>
            )}
          </Stack>
        </Card>
      )}

      <Modal opened={confirmingFinish} onClose={finishModal.close} title="Finish this video?">
        <Stack>
          <Text size="sm">
            {earlier ? `You are watching version ${earlier.path.match(/\d+/)?.[0]}, not the latest: this is the one that will be kept as the finished video. ` : ''}
            {open.length > 0 ? `${open.length} note${open.length === 1 ? ' is' : 's are'} still open and will not be applied. ` : ''}
            You can reopen it later.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={finishModal.close}>
              Keep reviewing
            </Button>
            <Button
              loading={setFinal.isPending}
              onClick={() => {
                setFinal.mutate(true);
                finishModal.close();
              }}
            >
              Finish video ✓
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={confirmingTrim} onClose={trimModal.close} title={cuts.length === 1 ? 'Cut this stretch out?' : `Cut these ${cuts.length} stretches out?`}>
        <Stack>
          <Text size="sm">
            {cuts.map((cut) => `${clock(cut.start)} to ${clock(cut.end)}`).join(', ')} ({cutSeconds.toFixed(1)} seconds in all) will be removed from the video. Graphics, captions and your notes move with it. The video before the cut is kept.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={trimModal.close}>
              Keep it
            </Button>
            <Button
              loading={jobs.start.isPending}
              onClick={() => {
                if (cuts.length > 0) jobs.start.mutate({ kind: 'trim', cuts }, { onSuccess: () => setCuts([]) });
                trimModal.close();
              }}
            >
              Cut it out
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
