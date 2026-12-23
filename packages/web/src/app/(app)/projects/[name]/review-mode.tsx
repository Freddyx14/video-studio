'use client';

import type { Project } from '@contentskills/api-schema';
import { ActionIcon, Button, Card, Group, Modal, Portal, Select, Skeleton, Slider, Stack, Text, Textarea, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, unwrap } from '@/lib/api';
import { clock } from '@/lib/clock';
import { marksQuery, rememberMarks } from '@/lib/queries/marks';
import { projectKeys } from '@/lib/queries/projects';
import { setReviewFocus } from '@/lib/review-focus';
import { saveLink } from '@/lib/save-link';
import { Edits, shotName } from './edits';
import { OnScreen } from './on-screen';
import { useNotes } from './send-notes';
import { jobWords, useJobs } from './use-jobs';

/** A frame of the video, as a picture to send with a note. */
type Frame = { blob: Blob; preview: string; at: number };
/** What is being written about one shot and not yet saved: kept per shot, so switching shots loses nothing. `pin` is the frame taken when the typing began, `shots` the ones the user added. */
type Draft = { note: string; range: { start: number; end: number } | null; pin: Frame | null; pinOff: boolean; shots: Frame[] };
const EMPTY: Draft = { note: '', range: null, pin: null, pinOff: false, shots: [] };
/** A note carries this many pictures at most. */
const MAX_SHOTS = 8;
const framesOf = (draft: Draft) => (draft.pin ? [draft.pin, ...draft.shots] : draft.shots);
const release = (frames: Frame[]) => frames.forEach((frame) => URL.revokeObjectURL(frame.preview));

const ROWS_KEY = 'cs-review-rows';
const SPEEDS = ['1', '1.5', '2', '0.5'];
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

/** A small line icon, in the colour of the text around it. */
function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/**
 * The review editor for a finished video: watch it, choose a shot and say what should change there, run that
 * instruction now or keep it for later, and follow every instruction's state while the video keeps playing.
 */
export function ReviewMode({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const jobs = useJobs(project.name);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  // The chosen shot is state of its own, not where the playhead is: a draft stays on its shot while the video plays on.
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  // Cuts marked but not yet made: several can be marked across the video and made in one go, as on the open-source page.
  const [cuts, setCuts] = useState<{ start: number; end: number }[]>([]);
  const [confirmingTrim, trimModal] = useDisclosure(false);
  const [confirmingFinish, finishModal] = useDisclosure(false);
  /** Which video is on screen: the latest, or an earlier version kept beside it. */
  const [version, setVersion] = useState('latest');
  const [zoom, setZoom] = useState(1);
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const saving = useRef(false);

  const notes = useNotes(project, jobs.list);
  const { locked } = notes;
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
  }, [speed, files.data, source?.path]);

  const duration = project.duration ?? 0;
  const shotAt = (seconds: number) => project.sections.find((candidate) => seconds >= candidate.start - 0.001 && seconds < candidate.end) ?? project.sections.at(-1) ?? null;
  const playingShot = shotAt(time);
  const section = project.sections.find((candidate) => candidate.id === selected) ?? playingShot;
  const key = section?.id ?? '_';
  const draft = drafts[key] ?? EMPTY;
  const note = draft.note;
  const range = draft.range;
  const patch = (next: Partial<Draft>, id = key) => setDrafts((current) => ({ ...current, [id]: { ...(current[id] ?? EMPTY), ...next } }));
  const setRange = (next: { start: number; end: number } | null) => patch({ range: next });
  const span = range ?? (section ? { start: section.start, end: section.end } : { start: 0, end: Math.max(1, duration) });
  const seek = (seconds: number) => {
    if (video.current) video.current.currentTime = seconds;
    setTime(seconds);
  };
  const selectShot = (entry: Project['sections'][number], at = entry.start) => {
    setSelected(entry.id);
    seek(at);
  };
  const toggle = () => {
    if (video.current) void (video.current.paused ? video.current.play() : video.current.pause());
  };
  // The chosen shot follows the playhead, unless something is being written: then it stays put until the user moves it.
  const playingId = playingShot?.id ?? null;
  useEffect(() => {
    if (!playingId || playingId === selected) return;
    const writing = drafts[selected ?? ''];
    if (writing?.note.trim() || writing?.shots.length || document.activeElement === noteBox.current) return;
    setSelected(playingId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingId]);

  // The frame on screen, as a picture: pinned to a draft when the user starts typing, and sent with the instruction.
  const grab = async (): Promise<Frame | null> => {
    const element = video.current;
    if (!element || !element.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(element.videoWidth / 2);
    canvas.height = Math.round(element.videoHeight / 2);
    try {
      canvas.getContext('2d')?.drawImage(element, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
      return blob ? { blob, preview: URL.createObjectURL(blob), at: element.currentTime } : null;
    } catch {
      return null;
    }
  };
  const pinFrame = async (id = key) => {
    const pin = await grab();
    if (!pin) return;
    setDrafts((current) => {
      const old = current[id]?.pin;
      if (old) release([old]);
      return { ...current, [id]: { ...(current[id] ?? EMPTY), pin, pinOff: false } };
    });
  };
  /** Whether the frame on screen still has to be taken for the note: the user did not take it out, and has not added that same one. */
  const wantsPin = (from: Draft) => !from.pin && !from.pinOff && from.shots.length < MAX_SHOTS && !from.shots.some((shot) => Math.abs(shot.at - (video.current?.currentTime ?? 0)) < 0.05);
  const type = (text: string) => {
    patch({ note: text });
    if (text.trim() && !draft.note.trim() && wantsPin(draft)) void pinFrame(key);
  };
  const addShot = async (id = key) => {
    const shot = await grab();
    if (!shot) {
      notifications.show({ color: 'red', message: 'No se pudo tomar la captura. Espera a que el video cargue e inténtalo de nuevo.' });
      return;
    }
    setDrafts((current) => {
      const from = current[id] ?? EMPTY;
      return framesOf(from).length >= MAX_SHOTS ? current : { ...current, [id]: { ...from, shots: [...from.shots, shot] } };
    });
  };
  const dropShot = (frame: Frame) => {
    release([frame]);
    patch(frame === draft.pin ? { pin: null, pinOff: true } : { shots: draft.shots.filter((shot) => shot !== frame) });
    // The button pressed is gone with its picture: leave the keyboard where the note is written.
    noteBox.current?.focus();
  };

  // While the editor is open the page gives it the room, and the page's "more" menu carries what is rarely needed.
  const downloadName = `${(project.title ?? project.name).replace(/[^\w .-]+/g, '').trim() || project.name}.mp4`;
  useLayoutEffect(() => {
    setReviewFocus({ download: source?.url ? { url: source.url, name: downloadName } : null, sheet: sheet?.url ?? null });
  }, [source?.url, sheet?.url, downloadName]);
  useLayoutEffect(() => () => setReviewFocus(null), []);
  // A pinned frame's preview is a link the browser holds open: let every one go when the editor closes.
  const draftsNow = useRef(drafts);
  draftsNow.current = drafts;
  useEffect(
    () => () => {
      for (const draft of Object.values(draftsNow.current)) release(framesOf(draft));
    },
    [],
  );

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
      selectShot(next);
      return;
    }
    // Space plays and pauses wherever the focus is, as in any editor: after a click on a scene, a note or a button
    // the focus is on that control, and the video itself would otherwise toggle a second time (its own key). Enter
    // still presses a focused button. Only a tab, a menu or a list keeps its own space. The timeline's ruler and the bar
    // under the video are sliders that do nothing with space, and a click to jump leaves the focus on them: space plays.
    if (event.key === ' ') {
      // A dialog over the editor keeps its own keys.
      if (target?.closest('[role="dialog"]')) return;
      if (target?.closest('[role="tab"], [role="menuitem"], [role="option"], [role="listbox"], [role="combobox"]')) return;
      // On the video itself the browser's own controls already play and pause on space: doing it here too undoes it.
      if (target === video.current) return;
      event.preventDefault();
      if (!event.repeat) void (video.current.paused ? video.current.play() : video.current.pause());
      return;
    }
    if (target?.closest('button, a, [role="slider"], [role="tab"], [role="menuitem"]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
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

  // Saving a note keeps it as pending. With `fix` that one note is then sent, and the others stay as they are.
  const add = useMutation({
    mutationFn: async (_: { fix: boolean }) => {
      const id = key;
      const held = draft;
      const where = span;
      const pictures: string[] = [];
      // Every note carries a picture of what was on screen, so the agent sees what the user saw: the frame pinned
      // while typing, or failing that the frame showing now. Only a frame the user removed on purpose is left out.
      const extra = wantsPin(held) ? await grab() : null;
      for (const [index, frame] of [...(extra ? [extra] : []), ...framesOf(held)].slice(0, MAX_SHOTS).entries()) {
        // A picture is a help, not a condition: if it cannot be saved the note is still saved.
        try {
          const path = `review-shots/${frame.at.toFixed(2)}s-${Date.now()}-${index}.jpg`;
          const { file, upload } = await unwrap(api.files.createUpload({ params: { name: project.name }, body: { path, contentType: 'image/jpeg' } }));
          const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: frame.blob });
          if (!sent.ok) throw new Error('upload refused');
          await unwrap(api.files.completeUpload({ params: { name: project.name, id: file.id } }));
          pictures.push(path);
        } catch {
          notifications.show({ id: 'shot-lost', color: 'yellow', message: 'No se pudo adjuntar alguna captura, así que la nota se guardó sin ella.' });
        }
      }
      if (extra) release([extra]);
      const mark = await unwrap(api.marks.add({ params: { name: project.name }, body: { note: held.note.trim(), kind: 'change', stage: 'video', section: section?.id ?? '', start: where.start, end: where.end, shots: pictures } }));
      return { mark, id, held };
    },
    onSuccess: async ({ mark, id, held }, { fix }) => {
      setDrafts((current) => {
        const next = { ...current };
        const draft = next[id];
        if (!draft) return current;
        // What was typed or added while this one was being saved is the start of the next note: keep it.
        const more = draft.note === held.note ? '' : draft.note.startsWith(held.note) ? draft.note.slice(held.note.length).trimStart() : draft.note;
        const shots = draft.shots.filter((shot) => !held.shots.includes(shot));
        if (more || shots.length > 0) next[id] = { ...draft, note: more, pin: null, shots };
        else delete next[id];
        return next;
      });
      release(framesOf(held));
      await rememberMarks(queryClient, project.name, [mark]);
      // The note is safe from here on: if sending fails it stays in the list as pending, and the message says so.
      if (fix) notes.send.mutate([mark]);
      else {
        notifications.show({ id: 'note-saved', message: locked ? 'Nota guardada en Pendientes. Reabre el video para enviarla.' : 'Nota guardada en Pendientes.' });
        void queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey });
      }
      void queryClient.invalidateQueries({ queryKey: ['projects', 'one', project.name, 'review-shots'] });
    },
    onError: (error) => notifications.show({ color: 'red', title: 'No se pudo guardar la nota', message: error.message }),
    onSettled: () => {
      saving.current = false;
    },
  });
  const setFinal = useMutation({
    mutationFn: (finished: boolean) => unwrap(finished ? api.projects.finish({ params: { name: project.name }, body: earlier ? { file: earlier.path } : {} }) : api.projects.reopen({ params: { name: project.name } })),
    onSuccess: (next) => {
      queryClient.setQueryData(projectKeys.one(project.name), next);
      notifications.show({ message: next.finishedAt ? 'Terminado. Esta versión se conserva tal como está.' : 'Reabierto.' });
      setVersion('latest');
      void files.refetch();
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  /** Where on the timeline a pointer is, in seconds. */
  const timeAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(duration, ((event.clientX - box.left) / box.width) * duration));
  };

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
  // A talking-head video has one still a section (out/review/02-<section>.jpg). A faceless one has one a shot
  // (out/review/05-<shot>.jpg), numbered over the whole video, and a section holds several shots: it shows its first.
  const shotOrder = project.sections.flatMap((entry) => entry.shots ?? []);
  const thumbOf = (index: number, id: string) => {
    const first = project.sections[index]?.shots?.[0];
    const [number, name] = first ? [shotOrder.indexOf(first), first] : [index, id];
    const exact = `out/review/${String(number + 1).padStart(2, '0')}-${name}.jpg`;
    // Numbered otherwise (stills drawn before shots were added or moved): the still of that name is still the nearest picture.
    const found = files.data?.find((file) => file.path === exact) ?? files.data?.find((file) => file.path.replace(/^out\/review\/\d+/, '') === `-${name}.jpg`);
    return found?.url ?? null;
  };
  // What is happening to one section: being re-made now, or its last change failed.
  // A whole-video make re-makes every section.
  const stateOf = (id: string): 'working' | 'failed' | null => {
    if (jobs.active?.section === id || jobs.active?.kind === 'make') return 'working';
    const last = jobs.list.find((job) => job.section === id && (job.kind === 'patch' || job.kind === 'preview'));
    return last?.status === 'failed' && last.kind === 'patch' ? 'failed' : null;
  };

  const videoMarks = notes.marks.filter((mark) => mark.stage === 'video');
  const open = videoMarks.filter((mark) => mark.status !== 'done' && mark.kind !== 'keep');
  // What the selection holds: the words spoken there.
  const lane = (id: string) => project.lanes.find((entry) => entry.id === id)?.items.filter((item) => overlaps(item, span)) ?? [];
  const said = lane('words').map((item) => item.label).join(' ');
  const shotNumber = section ? project.sections.indexOf(section) + 1 : 0;
  const tick = TICK_STEPS.find((step) => duration / step <= 12 * zoom) ?? 600;
  const pct = (seconds: number) => `${(seconds / duration) * 100}%`;
  const canTrim = project.kind === 'footage' && !project.finishedAt && !jobs.busy && section !== null && !earlier;

  const submit = (fix: boolean) => {
    // A second press can come before the button has been drawn as busy.
    if (saving.current || !note.trim()) return;
    saving.current = true;
    add.mutate({ fix: fix && !locked });
  };
  const frames = framesOf(draft);
  const onMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  // Full screen brings the browser's own controls with it, and gives them back on the way out.
  const fullScreen = () => {
    const element = video.current;
    if (!element) return;
    element.controls = true;
    const leave = () => {
      if (document.fullscreenElement === element) return;
      element.controls = false;
      document.removeEventListener('fullscreenchange', leave);
    };
    document.addEventListener('fullscreenchange', leave);
    void element.requestFullscreen().catch(leave);
  };

  return (
    <Stack gap="md" className="cs-review">
      {/* What acts on the whole video sits in the page's one slim header; the rest is in its "more" menu. */}
      <Portal target="#cs-project-actions">
        <Group justify="flex-end" gap="xs" wrap="nowrap">
          {versions.length > 0 && !project.finishedAt && (
            <Select
              aria-label="Qué versión ver"
              size="xs"
              w={180}
              allowDeselect={false}
              value={version}
              onChange={(value) => value && setVersion(value)}
              data={[{ value: 'latest', label: 'Viendo: la más reciente' }, ...versions.map((file) => ({ value: file.path, label: `Anterior: versión ${file.path.match(/\d+/)?.[0]}` }))]}
            />
          )}
          <Button
            size="compact-md"
            className="cs-b1"
            variant={project.finishedAt ? 'default' : 'filled'}
            loading={setFinal.isPending}
            title={project.finishedAt ? undefined : 'Marca esta versión como la terminada. Puedes reabrirla.'}
            onClick={() => (project.finishedAt ? setFinal.mutate(false) : open.length > 0 || earlier ? finishModal.open() : setFinal.mutate(true))}
          >
            {project.finishedAt ? 'Reabrir video' : 'Terminar video ✓'}
          </Button>
          {/* In plain sight, not in the "more" menu: it is what people come here for. */}
          {source?.url && (
            <Button size="compact-md" className="cs-b1 cs-save" component="a" href={saveLink(source.url, downloadName)} download={downloadName}>
              Descargar video
            </Button>
          )}
        </Group>
      </Portal>

      {/* The video, what to say about the chosen shot, and every instruction with its state: side by side, always in view. */}
      <div className="cs-edit">
        <div className="cs-edit-stage">
          <div className="cs-phone">
            {files.isPending ? (
              <Skeleton h="100%" />
            ) : source?.url ? (
              <video
                ref={video}
                key={source.path}
                src={source.url}
                crossOrigin="anonymous"
                playsInline
                muted={muted}
                loop={loop && !range}
                preload="metadata"
                aria-label="El video"
                onClick={(event) => {
                  if (!event.currentTarget.controls) toggle();
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(event) => {
                  const at = event.currentTarget.currentTime;
                  // With a range marked, Loop plays that range over.
                  if (loop && range && (at >= range.end || at < range.start - 0.05)) event.currentTarget.currentTime = range.start;
                  // A stretch marked to be cut is skipped, so the video plays as it will be.
                  // Cuts are marked on the latest video; an earlier version has its own timing and plays whole.
                  const skipped = earlier ? undefined : cuts.find((cut) => at >= cut.start && at < cut.end - 0.03);
                  if (skipped && !event.currentTarget.paused) event.currentTarget.currentTime = skipped.end;
                  setTime(at);
                }}
              />
            ) : (
              <Stack align="center" justify="center" h="100%" p="lg" gap="xs" style={{ position: 'absolute', inset: 0 }}>
                <Text c="var(--cs-on-stage)" size="sm" ta="center">
                  {files.isError ? 'No se pudo cargar el video.' : 'No se encontró el video. Vuelve a hacerlo desde el storyboard.'}
                </Text>
                {files.isError && (
                  <Button size="compact-sm" variant="default" onClick={() => void files.refetch()}>
                    Reintentar
                  </Button>
                )}
              </Stack>
            )}
          </div>
          {/* A thin line under the picture to see and move where the video is. */}
          <Slider className="cs-scrub" aria-label="Posición en el video" size={3} thumbSize={11} color="var(--cs-accent)" label={null} min={0} max={Math.max(0.1, duration)} step={0.01} value={Math.min(time, duration)} onChange={seek} disabled={!source?.url} />
          {/* One row of playback controls, and no second set drawn over the picture. */}
          <Group gap={2} className="cs-edit-controls">
            <ActionIcon size="md" variant="subtle" color="dark" aria-label={playing ? 'Pausa' : 'Reproducir'} title={playing ? 'Pausa (Espacio)' : 'Reproducir (Espacio)'} disabled={!source?.url} onClick={toggle}>
              <Icon d={playing ? 'M8 5v14M16 5v14' : 'M8 5v14l11-7z'} />
            </ActionIcon>
            <ActionIcon size="sm" variant="subtle" color="gray" className="cs-step" aria-label="Retroceder un fotograma" title="Retroceder un fotograma (←)" onClick={() => seek(Math.max(0, time - 1 / fps))}>
              <Icon d="M15 6l-6 6 6 6" />
            </ActionIcon>
            <ActionIcon size="sm" variant="subtle" color="gray" className="cs-step" aria-label="Avanzar un fotograma" title="Avanzar un fotograma (→)" onClick={() => seek(time + 1 / fps)}>
              <Icon d="M9 6l6 6-6 6" />
            </ActionIcon>
            <ActionIcon size="sm" variant={loop ? 'light' : 'subtle'} color={loop ? 'dark' : 'gray'} aria-pressed={loop} aria-label={range ? 'Repetir el tramo marcado' : 'Repetir el video'} title={range ? 'Reproducir el tramo marcado una y otra vez (L)' : 'Reproducir el video una y otra vez (L)'} onClick={() => setLoop(!loop)}>
              ↻
            </ActionIcon>
            {/* One press moves to the next speed, so the control is a single small button. */}
            <Button size="compact-xs" variant="subtle" color="gray" px={5} className="cs-speed" aria-label={`Velocidad de reproducción ${speed}×. Púlsalo para cambiarla.`} title="Velocidad de reproducción" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? '1')}>
              {speed}×
            </Button>
            <Text className="cs-count" size="xs" mx="auto" style={{ whiteSpace: 'nowrap' }} title={earlier ? 'Una versión anterior' : undefined}>
              {clock(time)} / {clock(duration)}
            </Text>
            <ActionIcon size="sm" variant="subtle" color="gray" aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar el sonido'} title={muted ? 'Activar el sonido' : 'Silenciar el sonido'} onClick={() => setMuted(!muted)}>
              <Icon d={muted ? 'M5 10v4h3l4 4V6l-4 4zM16 9.5l5 5M21 9.5l-5 5' : 'M5 10v4h3l4 4V6l-4 4zM16 9a4 4 0 0 1 0 6'} />
            </ActionIcon>
            <ActionIcon size="sm" variant="subtle" color="gray" aria-label="Pantalla completa" title="Pantalla completa" disabled={!source?.url} onClick={fullScreen}>
              <Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </ActionIcon>
          </Group>
        </div>

        <div className="cs-edit-composer">
          <div>
            <Text fw={700} fz={18} lh={1.25}>
              {section ? `Escena ${shotNumber} · ${shotName(section)}` : 'Todo el video'}
            </Text>
            <Text size="xs" c="dimmed" className="cs-count">
              {clock(span.start)} – {clock(span.end)}
              {range ? ' · parte de esta escena' : ''}
            </Text>
          </div>
          <Textarea
            ref={noteBox}
            aria-label="¿Qué debería cambiar en esta escena?"
            placeholder="¿Qué debería cambiar aquí? Por ejemplo: haz más grande este gráfico"
            autosize
            minRows={3}
            maxRows={8}
            maxLength={2000}
            value={note}
            onChange={(event) => type(event.currentTarget.value)}
            onKeyDown={(event) => {
              // ⌘↵ = Fix now.
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && note.trim()) {
                event.preventDefault();
                submit(true);
              }
            }}
          />
          {/* The frame that was on screen when the typing began comes first, so "this" has a picture; then the ones added. */}
          {frames.length > 0 && (
            <ul className="cs-shots" aria-label="Capturas de esta nota">
              {frames.map((frame) => (
                <li key={frame.preview}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={frame.preview} alt={`Captura en ${clock(frame.at)}`} />
                  <button type="button" aria-label={`Quitar la captura en ${clock(frame.at)}`} title="Quitar" onClick={() => dropShot(frame)}>
                    <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Group gap={6} className="cs-note-actions">
            <Button
              variant={note.trim() ? 'filled' : 'default'}
              className="cs-go cs-b2"
              aria-keyshortcuts={onMac ? 'Meta+Enter' : 'Control+Enter'}
              loading={add.isPending && add.variables.fix}
              disabled={!note.trim() || add.isPending || locked}
              title={locked ? 'El video está terminado. Reábrelo para corregirlo.' : 'Guarda esta nota y se la envía a Claude ahora. Puedes seguir revisando.'}
              onClick={() => submit(true)}
            >
              Corregir ahora
            </Button>
            <Button variant="default" className="cs-b2" loading={add.isPending && !add.variables.fix} disabled={!note.trim() || add.isPending} title="Guarda esta nota sin enviarla. Luego envías todas juntas." onClick={() => submit(false)}>
              Agregar a pendientes
            </Button>
            <Button variant="default" className="cs-b2" disabled={!source?.url || frames.length >= MAX_SHOTS} title={frames.length >= MAX_SHOTS ? `Una nota lleva hasta ${MAX_SHOTS} capturas` : 'Adjunta a la nota la imagen que se ve ahora'} onClick={() => void addShot()}>
              Agregar captura
            </Button>
            {!locked && (
              <Text size="xs" c="dimmed">
                {onMac ? '⌘↵' : 'Ctrl ↵'} para corregir ahora
              </Text>
            )}
          </Group>
          {said && (
            <Text size="sm" c="dimmed" fs="italic" lineClamp={4} title={said}>
              “{said.trim().replace(/[,;:]$/, '')}”
            </Text>
          )}
          <OnScreen theme={project.theme} items={lane} />
        </div>

        <Edits
          project={project}
          notes={notes}
          selected={section?.id ?? null}
          shotState={stateOf}
          working={jobs.active ? jobWords(jobs.active) : null}
          emphasis={!note.trim()}
          onSelect={selectShot}
          onReview={(mark) => {
            const home = project.sections.find((entry) => entry.id === mark.section);
            if (home) setSelected(home.id);
            seek(mark.start);
            void video.current?.play();
          }}
        />
      </div>

      {project.sections.length > 0 && duration > 0 && (
        <div>
          <Group justify="space-between" mb={6} mt={-6} className="cs-shots-head">
            <Group gap={8} align="baseline">
              <Text fw={700}>Escenas</Text>
              <Text size="xs" c="dimmed" className="cs-count">
                {project.sections.length} · {clock(duration)}
              </Text>
            </Group>
            <Group gap={6}>
              {/* Trimming a shot to where the video is paused is always one click away; zoom comes with the detail rows. */}
              {project.kind === 'footage' && (
                <>
                  <Button size="compact-sm" className="cs-b3 cs-ghost" variant="default" disabled={!canTrim || !playingShot || time - playingShot.start < 0.1} title="Corta la escena que se está reproduciendo desde su inicio hasta donde está el video ahora" onClick={() => playingShot && markCut(playingShot.start, time)}>
                    ✂ Cortar hasta aquí
                  </Button>
                  <Button size="compact-sm" className="cs-b3 cs-ghost" variant="default" disabled={!canTrim || !playingShot || playingShot.end - time < 0.1} title="Corta la escena que se está reproduciendo desde donde está el video ahora hasta su final" onClick={() => playingShot && markCut(time, playingShot.end)}>
                    ✂ Cortar desde aquí
                  </Button>
                </>
              )}
              {rows && (
                <>
                  <Text size="xs" c="dimmed">
                    Zoom
                  </Text>
                  <Slider aria-label="Acercar la línea de tiempo" w={110} size="sm" min={1} max={8} step={0.5} value={zoom} onChange={setZoom} label={(value) => `${value}×`} />
                </>
              )}
              <Tooltip
                multiline
                w={300}
                label={
                  <>
                    Espacio: reproducir o pausar · ← →: un fotograma (Mayús: un segundo)
                    <br />
                    ↑ ↓: escenas (en la tira) · M: escribir · L: repetir · Esc: toda la escena
                    <br />
                    Arrastra sobre la regla para marcar una parte del video.
                    <br />{onMac ? '⌘↵' : 'Ctrl ↵'}: corregir ahora lo que escribiste
                  </>
                }
              >
                <ActionIcon size="sm" variant="default" aria-label="Atajos de teclado" visibleFrom="sm">
                  ?
                </ActionIcon>
              </Tooltip>
              <Button size="compact-sm" className="cs-b3 cs-ghost" variant="default" aria-pressed={rows} title="Muestra u oculta el zoom y los gráficos, subtítulos y sonido de cada escena" onClick={() => setRows(!rows)}>
                {rows ? 'Menos detalle' : 'Más detalle'}
              </Button>
            </Group>
          </Group>
          {/* Row names are only needed once the graphics, captions and sound rows are open. */}
          <div className="cs-zoom" data-plain={!rows || project.lanes.length === 0 || undefined}>
            <div style={{ width: `${zoom * 100}%` }}>
              <Row>
                <div
                  className="cs-ruler"
                  role="slider"
                  tabIndex={0}
                  aria-label="Línea de tiempo: arrastra para marcar un tramo para una nota, usa las flechas para moverte"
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
                  onPointerCancel={() => (drag.current = null)}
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
              {rows && videoMarks.length > 0 && (
                <Row label="Notas">
                  <div className="cs-marks">
                    {videoMarks.map((mark) => (
                      <button
                        key={mark.id}
                        type="button"
                        data-done={mark.status === 'done' || undefined}
                        aria-label={`${mark.note} (${mark.status === 'done' ? 'hecha' : 'abierta'})`}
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
                        title={entry.title}
                        onClick={(event) => {
                          // A click lands on the moment under the pointer, as on the ruler above; the keyboard (no pointer) goes to the shot's start.
                          const box = event.currentTarget.getBoundingClientRect();
                          const across = event.detail === 0 || box.width === 0 ? 0 : Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
                          selectShot(entry, Math.min(entry.start + across * (entry.end - entry.start), Math.max(entry.start, entry.end - 0.02)));
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {thumb && <img src={thumb} alt="" loading="lazy" />}
                        {state && <span>{state === 'working' ? 'Editando…' : 'Falló'}</span>}
                        <b>
                          {project.sections.indexOf(entry) + 1} · {shotName(entry)}
                        </b>
                        {waiting > 0 && <u title={`${waiting} ${waiting === 1 ? 'nota sin resolver' : 'notas sin resolver'} en esta escena`}>{waiting}</u>}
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
                            title={`${item.label}${item.detail ? ` · ${item.detail}` : ''} (${clock(item.start)} – ${clock(item.end)}) · doble clic para marcarlo`}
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
                {cuts.length} {cuts.length === 1 ? 'corte marcado' : 'cortes marcados'} ({cutSeconds.toFixed(1)} s). El video se reproduce sin ellos.
              </Text>
              <Button size="compact-sm" disabled={jobs.busy} onClick={trimModal.open}>
                Hacer {cuts.length === 1 ? 'el corte' : 'los cortes'}
              </Button>
              <Button size="compact-sm" variant="default" onClick={() => setCuts([])}>
                Borrar
              </Button>
            </Group>
          )}
        </div>
      )}

      {project.kind === 'footage' && history.data && (history.data.changes.length > 0 || history.data.versions.length > 0) && (
        <Card>
          <Stack gap="sm">
            <div className="cs-kicker">Cambios hechos</div>
            {history.data.changes.map((change, index) => (
              <Group key={change.id} justify="space-between" wrap="nowrap">
                <Text size="sm" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <b>{change.section}</b> {change.label && `· ${change.label}`}{' '}
                  <Text span size="xs" c="dimmed">
                    {clock(change.start)} – {clock(change.end)}
                  </Text>
                </Text>
                <Button size="compact-sm" variant="default" disabled={jobs.busy || Boolean(project.finishedAt)} onClick={() => jobs.start.mutate({ kind: 'undo', change: index === 0 ? 'last' : change.id })}>
                  Deshacer
                </Button>
              </Group>
            ))}
            {versions.length > 0 && (
              <Text size="sm" c="dimmed">
                {versions.length === 1 ? 'Se conserva 1 versión anterior' : `Se conservan ${versions.length} versiones anteriores`}. Elige una en «Viendo» arriba para verla de nuevo.
              </Text>
            )}
          </Stack>
        </Card>
      )}

      <Modal opened={confirmingFinish} onClose={finishModal.close} title="¿Terminar este video?">
        <Stack>
          <Text size="sm">
            {earlier ? `Estás viendo la versión ${earlier.path.match(/\d+/)?.[0]}, no la más reciente: esta es la que se conservará como video terminado. ` : ''}
            {open.length > 0 ? `${open.length === 1 ? 'Queda 1 nota sin resolver y no se aplicará' : `Quedan ${open.length} notas sin resolver y no se aplicarán`}. ` : ''}
            Puedes reabrirlo más tarde.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={finishModal.close}>
              Seguir revisando
            </Button>
            <Button
              loading={setFinal.isPending}
              onClick={() => {
                setFinal.mutate(true);
                finishModal.close();
              }}
            >
              Terminar video ✓
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={confirmingTrim} onClose={trimModal.close} title={cuts.length === 1 ? '¿Cortar este tramo?' : `¿Cortar estos ${cuts.length} tramos?`}>
        <Stack>
          <Text size="sm">
            {cuts.map((cut) => `${clock(cut.start)} a ${clock(cut.end)}`).join(', ')} ({cutSeconds.toFixed(1)} segundos en total) se quitarán del video. Los gráficos, los subtítulos y tus notas se mueven con él. Se conserva el video anterior al corte.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={trimModal.close}>
              Conservarlo
            </Button>
            <Button
              loading={jobs.start.isPending}
              onClick={() => {
                if (cuts.length > 0) jobs.start.mutate({ kind: 'trim', cuts }, { onSuccess: () => setCuts([]) });
                trimModal.close();
              }}
            >
              Cortar
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
