'use client';

import type { Job, Project } from '@contentskills/api-schema';
import { ActionIcon, Alert, Anchor, Button, Card, Group, List, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, unwrap } from '@/lib/api';
import { env } from '@/lib/env';
import { projectKeys } from '@/lib/queries/projects';
import { marksQuery } from '@/lib/queries/marks';
import { countStates } from './note-state';
import { NoteStatus, notesCount, Presence, useNotes } from './send-notes';
import { StoryboardPlayer, type PlayerHandle } from './storyboard-player';
import { jobWords, useJobs } from './use-jobs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Loose = Record<string, any>;

interface Scene {
  id: string;
  /** What is said in it. */
  line: string;
  /** For a talking-head video: the section's name, shown above the words. */
  title?: string;
  pieces: string[];
  /** For a talking-head video: the effects on the clip that start in it. */
  effects: string[];
  /** Where it falls in the video, when that is known. */
  start: number;
  end: number;
  /** For a video from a script: how many options the scene's picture holds side by side, and which one is chosen. */
  options?: number;
  pick?: number;
}

/** A scene's picture shows every option side by side: where to hold it so the chosen one is what shows. */
const chosenOption = (scene: Scene | undefined) => (scene?.options && scene.options > 1 ? { objectPosition: `${((scene.pick ?? 0) / (scene.options - 1)) * 100}% 50%` } : undefined);

/** The scenes a person reviews: each shot of a faceless video, or each section of a talking-head one. */
function scenesOf(project: Project): Scene[] {
  const storyboard = project.storyboard as Loose;
  if (project.kind === 'shots') {
    // Authored JSON: anything may be missing or the wrong shape, and this page is where that gets fixed.
    return (Array.isArray(storyboard.shots) ? storyboard.shots : []).map((entry: unknown, index: number) => {
      const shot: Loose = entry && typeof entry === 'object' ? (entry as Loose) : {};
      const candidates: unknown[] = Array.isArray(shot.candidates) ? shot.candidates : [];
      const pick = typeof shot.pick === 'number' && shot.pick >= 0 && shot.pick < candidates.length ? shot.pick : 0;
      const picked = candidates[pick];
      const candidate: Loose = picked && typeof picked === 'object' ? (picked as Loose) : {};
      const pieces = [candidate.background, candidate.visual, ...[candidate.overlay].flat()].map((slot: Loose | undefined) => slot?.piece).filter((piece): piece is string => typeof piece === 'string');
      const id = String(shot.id ?? index + 1);
      const section = project.sections.find((entry) => entry.shots?.includes(id));
      return { id, line: String(shot.narration ?? ''), pieces, effects: [], start: section?.start ?? 0, end: section?.end ?? 1, options: candidates.length, pick };
    });
  }
  const words = project.lanes.find((lane) => lane.id === 'words')?.items ?? [];
  return project.sections.map((section) => ({
    id: section.id,
    title: section.title,
    // The words spoken in the section, as the open-source page shows them.
    line: words
      .filter((word) => word.start >= section.start - 0.01 && word.start < section.end)
      .map((word) => word.label)
      .join(' '),
    start: section.start,
    end: section.end,
    pieces: (Array.isArray(storyboard.overlays) ? storyboard.overlays : [])
      .filter((overlay: Loose | null) => overlay && typeof overlay.piece === 'string' && overlay.start >= section.start - 0.01 && overlay.start < section.end)
      .map((overlay: Loose) => overlay.piece),
    effects: (Array.isArray(storyboard.effects) ? storyboard.effects : [])
      .filter((effect: Loose | null) => effect && typeof effect.name === 'string' && effect.at >= section.start - 0.01 && effect.at < section.end)
      .map((effect: Loose) => effect.name),
  }));
}

/** What a scene adds to the picture, in plain words: its graphics, then its effects, each once. */
const editsOf = (scene: Scene) => [...new Set([...scene.pieces.map((piece) => piece.split('/').pop() ?? piece), ...scene.effects])].map((name) => name.replace(/[-_]/g, ' '));

/** 0:07 for a moment in the video. */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Copies text for the user to paste into their agent's chat, and says so. */
async function copyForAgent(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    notifications.show({ message: 'Copiado' });
  } catch {
    // No clipboard access: show it to copy by hand.
    notifications.show({ title: 'Envíale esto a tu agente', message: text, autoClose: false });
  }
}

function SceneNote({ project, scene, start, end, locked }: { project: string; scene: string; start: number; end: number; locked: boolean }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const add = useMutation({
    mutationFn: () => unwrap(api.marks.add({ params: { name: project }, body: { note, stage: 'storyboard', section: scene, start, end: Math.max(end, start + 0.1) } })),
    onSuccess: async () => {
      setNote('');
      notifications.show({ message: locked ? 'Nota guardada. Reabre el video para enviarla.' : 'Nota guardada. Envíala a Claude con el botón de abajo cuando termines.' });
      await queryClient.invalidateQueries({ queryKey: marksQuery(project).queryKey });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (note.trim() && !add.isPending) add.mutate();
  }
  return (
    <form onSubmit={submit}>
      <Group gap="xs" wrap="wrap">
        <TextInput aria-label={`Nota en la escena ${scene}`} placeholder="Escribe qué debería cambiar…" maxLength={2000} value={note} onChange={(event) => setNote(event.currentTarget.value)} style={{ flex: 1, minWidth: 160 }} />
        {note.trim() && (
          <Button type="submit" variant="default" loading={add.isPending}>
            Agregar nota
          </Button>
        )}
      </Group>
    </form>
  );
}

/**
 * The storyboard page: every scene with its picture and its line, a note box on
 * each, a phone-sized look at the one selected, and one bar at the bottom that
 * always says what happens next.
 */
export function StoryboardMode({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const jobs = useJobs(project.name);
  const [current, setCurrent] = useState(0);
  const player = useRef<PlayerHandle>(null);
  const scenes = scenesOf(project);
  const sending = useNotes(project, jobs.list);
  const marks = sending.query;
  const stills = useQuery({
    queryKey: ['projects', 'one', project.name, 'stills'],
    queryFn: async () => (await unwrap(api.files.list({ params: { name: project.name }, query: { prefix: 'out/review/' } }))).files,
    refetchInterval: jobs.active ? 4000 : 20_000,
  });
  // out/review/03-skip.jpg is the still of shot "skip".
  const stillOf = (sceneId: string) => stills.data?.find((file) => new RegExp(`/\\d+-${sceneId.replace(/[^a-z0-9-]/gi, '')}\\.jpg$`).test(file.path))?.url ?? null;
  // Scenes made as clips of their own (a section preview or change): they play on hover, as they will look.
  const clips = useQuery({
    queryKey: ['projects', 'one', project.name, 'sections', jobs.latest('patch')?.id, jobs.latest('preview')?.id],
    queryFn: async () => (await unwrap(api.files.list({ params: { name: project.name }, query: { prefix: 'out/sections/' } }))).files,
    enabled: project.kind === 'footage',
    staleTime: 20 * 60 * 1000,
  });
  const clipOf = (sceneId: string) => clips.data?.find((file) => file.path === `out/sections/${sceneId}.mp4`)?.url ?? null;
  const [hovered, setHovered] = useState<string | null>(null);

  // "Your video at a glance": one drawn picture every few seconds (the frames job in strip mode), for a talking-head video.
  const glance = useQuery({
    queryKey: ['projects', 'one', project.name, 'glance', jobs.latest('frames')?.id],
    enabled: project.kind === 'footage',
    staleTime: 20 * 60 * 1000,
    queryFn: async () => {
      const files = (await unwrap(api.files.list({ params: { name: project.name }, query: { prefix: 'out/review/strip/' } }))).files;
      const index = files.find((file) => file.path === 'out/review/strip/strip.json');
      if (!index?.url) return null;
      const strip = (await (await fetch(index.url)).json()) as { made?: number; step?: number; frames?: { t: number; file: string }[] };
      const frames = (strip.frames ?? []).flatMap((frame) => {
        const url = files.find((file) => file.path === `out/review/strip/${frame.file}`)?.url;
        return url && typeof frame.t === 'number' ? [{ t: frame.t, url }] : [];
      });
      return frames.length > 0 ? { made: strip.made ?? 0, step: strip.step ?? 0, frames } : null;
    },
  });
  const glanceOld = Boolean(glance.data && glance.data.made < new Date(project.updatedAt).getTime() - 2000);

  // What the user has already seen of each scene, to mark one "Updated" when the agent has answered a note since.
  const seenKey = `sb:${project.name}:seen`;
  const [seen, setSeen] = useState<number | null>(null);
  useEffect(() => {
    setSeen(Number(globalThis.localStorage?.getItem(seenKey)) || 0);
    // Having had the page open a little while counts as having seen it.
    const timer = setTimeout(() => globalThis.localStorage?.setItem(seenKey, String(Date.now())), 5000);
    return () => clearTimeout(timer);
  }, [seenKey]);
  const like = useMutation({
    mutationFn: (scene: Scene) => unwrap(api.marks.add({ params: { name: project.name }, body: { note: 'Se ve bien', kind: 'keep', stage: 'storyboard', section: scene.id, start: scene.start, end: Math.max(scene.end, scene.start + 0.1) } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey }),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  const notesOn = (sceneId: string) => sending.marks.filter((mark) => mark.stage === 'storyboard' && mark.section === sceneId);
  const unresolved = sending.marks.filter((mark) => mark.stage === 'storyboard' && mark.status !== 'done' && mark.kind !== 'keep');
  const waiting = unresolved.length;
  const { locked } = sending;
  // What the bar's button sends: the notes only saved, or failing that the ones that failed or stopped moving.
  const unsent = unresolved.filter((mark) => sending.stateOf(mark) === 'todo');
  const toSend = unsent.length > 0 ? unsent : unresolved.filter(sending.resend);
  // Removing a note asks first, in place: the id of the one being asked about.
  const [confirmingNote, setConfirmingNote] = useState<string | null>(null);
  const removeNote = useMutation({
    mutationFn: (id: string) => unwrap(api.marks.remove({ params: { name: project.name, id } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey }),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  // The video can be asked for while the scenes are only waiting to be drawn or being drawn: it takes its turn after them.
  const makeBlocked = jobs.start.isPending || Boolean(jobs.active && !['frames', 'stills', 'sketch'].includes(jobs.active.kind));
  const approveAndMake = useMutation({
    mutationFn: async (draft: boolean) => {
      if (!project.approval.approved) {
        const approved = await unwrap(api.projects.approve({ params: { name: project.name }, body: { revision: project.revision } }));
        queryClient.setQueryData(projectKeys.one(project.name), approved);
      }
      await jobs.start.mutateAsync(draft ? { kind: 'make', scale: 0.5 } : { kind: 'make' });
    },
    onError: (error) => {
      notifications.show({ color: 'red', message: error.message });
      void queryClient.invalidateQueries({ queryKey: projectKeys.one(project.name) });
    },
  });

  const withdraw = useMutation({
    mutationFn: () => unwrap(api.projects.revokeApproval({ params: { name: project.name } })),
    onSuccess: (next) => queryClient.setQueryData(projectKeys.one(project.name), next),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  const { problems } = project.check;
  const valid = problems.length === 0;
  const made = project.madeAt !== null;
  const selected = scenes[current];
  const picture = selected ? stillOf(selected.id) : null;

  // The pictures are part of the storyboard: a valid one draws them without being asked, once for each version of it,
  // when it has none yet or when the ones it has were drawn from an older version (the agent saved a change).
  const drawKind = project.kind === 'shots' ? 'stills' : 'frames';
  const undrawn = valid && scenes.length > 0 && stills.isSuccess && !scenes.some((scene) => stillOf(scene.id));
  // The scene pictures are the files out/review/NN-<scene>.jpg; a frames job of chosen moments writes others.
  const drewScenes = (job: Job) => job.status === 'succeeded' && job.outputs.some((file) => /^out\/review\/\d+-[^/]+\.jpg$/.test(file.path));
  const drawnAt = jobs.list.find((job) => job.kind === drawKind && drewScenes(job))?.revision ?? null;
  const outdated = valid && scenes.length > 0 && stills.isSuccess && !undrawn && drawnAt !== null && drawnAt < project.revision;
  // Tried already for this version: it drew them, or it failed (asking again would only stop the same way). A failed
  // frames job of chosen moments does not count: it still leaves its frames in out/frames/, and draws no scenes.
  const tried = jobs.list.some(
    (job) =>
      job.kind === drawKind &&
      job.revision === project.revision &&
      (drewScenes(job) || (job.status === 'failed' && !job.outputs.some((file) => file.path.startsWith('out/frames/')))),
  );
  const asked = useRef<number | null>(null);
  const { mutate: startJob } = jobs.start;
  useEffect(() => {
    if (!(undrawn || outdated) || !jobs.loaded || jobs.busy || tried || asked.current === project.revision) return;
    asked.current = project.revision;
    startJob(drawKind === 'stills' ? { kind: 'stills' } : { kind: 'frames', mode: 'scenes' });
  }, [undrawn, outdated, jobs.loaded, jobs.busy, tried, project.revision, drawKind, startJob]);
  // Where this video is on its way: Story → Pictures → Preview → Your video.
  const done = [scenes.length > 0 && valid, Boolean(stills.data?.length), project.approval.approved || made, made];
  const step = done.indexOf(false);
  const voice = (project.storyboard as Loose).voice as Loose | undefined;
  const voiceTag =
    project.kind === 'footage'
      ? 'Tu voz, de tu grabación'
      : voice?.recording || voice?.provider === 'recorded'
        ? 'Tu voz'
        : voice?.provider === 'elevenlabs'
          ? 'Voz de ElevenLabs'
          : made
            ? 'Voz incluida'
            : 'Voz incluida · los tiempos son estimados hasta que se haga el video';
  // The live player says which voice it plays; this line is for when it is not there.
  const playerShown = valid && scenes.length > 0 && Boolean(env.previewUrl);
  const failed = jobs.latest('make');
  const failure = !jobs.active && failed?.status === 'failed' ? ((failed.error ?? '').split('\n').find((line) => /FAIL|Error|failed/i.test(line)) ?? 'Se detuvo antes de terminar.').trim().slice(0, 220) : null;

  return (
    <>
      {!valid && (
        <Alert color="yellow" title={`${problems.length} ${problems.length === 1 ? 'cosa por corregir' : 'cosas por corregir'} antes de poder aprobar esto`} mb="lg">
          <List size="sm" spacing={6}>
            {problems.map((problem, index) => (
              <List.Item key={index} style={{ overflowWrap: 'anywhere' }}>
                {problem}
              </List.Item>
            ))}
          </List>
          <Text size="sm" mt="sm" c="dimmed">
            Pídele a tu agente que las corrija. Esta página se actualiza cuando guarde.
          </Text>
          <Button size="compact-sm" variant="default" mt="xs" onClick={() => void copyForAgent(problems.join('\n'))}>
            Copiar esto para mi agente
          </Button>
        </Alert>
      )}

      <Group gap="xs" mb="lg" wrap="wrap">
        {['Historia', 'Imágenes', 'Tu aprobación', 'Tu video'].map((name, index) => (
          <span key={name} className="cs-pill" data-tone={done[index] ? 'ok' : 'plain'} data-current={index === step || undefined} aria-current={index === step ? 'step' : undefined}>
            {done[index] ? '✓' : `${index + 1}.`} {name}
          </span>
        ))}
        {!playerShown && (
          <Text size="xs" c="dimmed" ml="xs">
            {voiceTag}
          </Text>
        )}
      </Group>

      {scenes.length > 0 && (
        <Card mb="lg">
          <Stack gap="sm">
            <Group justify="space-between" align="flex-start" wrap="wrap">
              <div>
                <Text fw={700}>Storyboard</Text>
                <Text size="sm" c="dimmed">
                  {stills.isError
                    ? 'No se pudieron cargar las imágenes.'
                    : undrawn
                      ? jobs.active
                        ? 'Dibujando un cuadro por escena…'
                        : 'Un cuadro por escena, en orden, con los gráficos previstos. Aún sin dibujar.'
                      : outdated
                        ? jobs.active
                          ? 'El storyboard cambió desde que se dibujaron. Dibujándolos de nuevo…'
                          : 'El storyboard cambió desde que se dibujaron. Pulsa «Dibujar de nuevo» para actualizarlos.'
                        : 'Un cuadro por escena, en orden, con los gráficos previstos. No se edita nada hasta que apruebes.'}
                </Text>
              </div>
              {stills.isError ? (
                <Button size="compact-sm" variant="default" onClick={() => void stills.refetch()}>
                  Reintentar
                </Button>
              ) : (
                <Button
                  size="compact-sm"
                  variant="default"
                  disabled={!valid || jobs.busy}
                  loading={jobs.start.isPending && (jobs.start.variables?.kind === 'stills' || (jobs.start.variables?.kind === 'frames' && jobs.start.variables.mode === 'scenes'))}
                  onClick={() => jobs.start.mutate(project.kind === 'shots' ? { kind: 'stills' } : { kind: 'frames', mode: 'scenes' })}
                >
                  {undrawn ? 'Dibujar los cuadros' : 'Dibujar de nuevo'}
                </Button>
              )}
            </Group>
            <div className="cs-frames" aria-label="El storyboard, cuadro por cuadro">
              {scenes.map((scene, index) => {
                const still = stillOf(scene.id);
                const edits = editsOf(scene);
                return (
                  <button
                    key={scene.id}
                    type="button"
                    data-current={index === current || undefined}
                    title="Haz clic para ver esta escena"
                    onClick={() => {
                      setCurrent(index);
                      player.current?.watch(scene.id, scene.start);
                    }}
                  >
                    <span className="cs-frames-pic">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {still && <img src={still} alt={`Cuadro ${index + 1}`} loading="lazy" style={chosenOption(scene)} />}
                      <b>{index + 1}</b>
                      {project.kind === 'footage' && <i>{clock(scene.start)}</i>}
                    </span>
                    <span className="cs-frames-line">{scene.line ? `“${scene.line}”` : (scene.title ?? 'Sin palabras')}</span>
                    {edits.length > 0 ? <span className="cs-frames-edit">+ {edits.join(' · ')}</span> : <span className="cs-frames-edit">Solo hablando</span>}
                  </button>
                );
              })}
            </div>
          </Stack>
        </Card>
      )}

      <Group align="flex-start" gap={32} wrap="nowrap" style={{ flexWrap: 'wrap' }}>
        <Stack gap="sm" w={{ base: '100%', sm: 280 }} className="cs-sticky-sm" style={{ flex: 'none' }}>
          {valid && scenes.length > 0 ? (
            <StoryboardPlayer
              ref={player}
              project={project}
              // While it plays, the scene on screen is the one marked in the list.
              onTime={(seconds, sceneId) => {
                const at = sceneId ? scenes.findIndex((scene) => scene.id === sceneId) : scenes.findIndex((scene) => seconds >= scene.start - 0.001 && seconds < scene.end);
                if (at >= 0 && (sceneId || project.kind === 'footage')) setCurrent(at);
              }}
              fallback={
                <div className="cs-phone">
                  {picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={picture} alt={`Escena ${current + 1}`} style={chosenOption(selected)} />
                  ) : (
                    <Stack align="center" justify="center" h="100%" p="lg" gap="xs" style={{ position: 'absolute', inset: 0 }}>
                      <Text c="var(--cs-on-stage)" size="sm" ta="center">
                        {stills.isError ? 'No se pudieron cargar las imágenes.' : scenes.length === 0 ? 'Aún no hay escenas.' : 'Esta escena aún no se ha dibujado. Pulsa «Dibujar los cuadros».'}
                      </Text>
                      {stills.isError && (
                        <Button size="compact-sm" variant="default" onClick={() => void stills.refetch()}>
                          Reintentar
                        </Button>
                      )}
                    </Stack>
                  )}
                </div>
              }
            />
          ) : (
            <div className="cs-phone">
              {picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={picture} alt={`Escena ${current + 1}`} style={chosenOption(selected)} />
              ) : (
                <Stack align="center" justify="center" h="100%" p="lg" gap="xs" style={{ position: 'absolute', inset: 0 }}>
                  <Text c="var(--cs-on-stage)" size="sm" ta="center">
                    {stills.isError ? 'No se pudieron cargar las imágenes.' : scenes.length === 0 ? 'Aún no hay escenas.' : 'Esta escena aún no se ha dibujado. Pulsa «Dibujar los cuadros».'}
                  </Text>
                  {stills.isError && (
                    <Button size="compact-sm" variant="default" onClick={() => void stills.refetch()}>
                      Reintentar
                    </Button>
                  )}
                </Stack>
              )}
            </div>
          )}
        </Stack>

        <Stack gap="sm" style={{ flex: 1 }} miw="min(320px, 100%)" maw={760}>
          {scenes.length === 0 ? (
            <Card>
              <Text fw={600}>Este storyboard está vacío</Text>
              <Text size="sm" c="dimmed">
                Pídele a tu agente que lo escriba. Aparecerá aquí a medida que lo guarde.
              </Text>
            </Card>
          ) : (
            scenes.map((scene, index) => {
              const still = stillOf(scene.id);
              const all = notesOn(scene.id);
              const liked = all.find((mark) => mark.kind === 'keep');
              const notes = all.filter((mark) => mark.kind !== 'keep');
              const asked = notes.filter((mark) => mark.status !== 'done').length;
              const fresh = seen !== null && seen > 0 && notes.some((mark) => mark.status === 'done' && mark.reply && new Date(mark.updatedAt).getTime() > seen);
              const clip = clipOf(scene.id);
              return (
                <Card key={scene.id} className="cs-scene" data-current={index === current || undefined}>
                  <button
                    type="button"
                    className="cs-scene-pic"
                    aria-label={`Ver la escena ${index + 1}`}
                    title="Haz clic para ver esta escena"
                    onMouseEnter={() => clip && setHovered(scene.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => {
                      setCurrent(index);
                      player.current?.watch(scene.id, scene.start);
                    }}
                  >
                    {clip && hovered === scene.id && <video src={clip} muted loop autoPlay playsInline />}
                    {(asked > 0 || fresh || liked) && (
                      <em data-tone={asked > 0 ? 'ask' : fresh ? 'new' : 'ok'}>{asked > 0 ? `✎ ${notesCount(asked)} sin resolver` : fresh ? 'Actualizada' : '✓ Se ve bien'}</em>
                    )}
                    <b>{index + 1}</b>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {still && <img src={still} alt="" loading="lazy" style={chosenOption(scene)} />}
                  </button>
                  <Stack gap={8} py="md" pr="md" style={{ flex: 1, minWidth: 0 }} justify="center">
                    {scene.title && <div className="cs-kicker">{scene.title}</div>}
                    <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
                      {scene.line ? `“${scene.line}”` : <Text span c="dimmed">Sin palabras en esta escena</Text>}
                    </Text>
                    {scene.pieces.length > 0 && (
                      <Group gap={6}>
                        {scene.pieces.slice(0, 4).map((piece, n) => (
                          <span key={n} className="cs-pill" data-tone="plain" title="El gráfico que se dibuja en esta escena">
                            {piece.split('/').pop()?.replace(/-/g, ' ')}
                          </span>
                        ))}
                      </Group>
                    )}
                    {notes.map((mark) => (
                      <div key={mark.id} className="cs-reply">
                        <Group gap={6} wrap="nowrap" align="flex-start">
                          <Text size="sm" style={{ overflowWrap: 'anywhere', flex: 1 }} td={mark.status === 'done' ? 'line-through' : undefined} c={mark.status === 'done' ? 'dimmed' : undefined}>
                            {mark.note}
                          </Text>
                          {confirmingNote !== mark.id && <NoteStatus state={sending.stateOf(mark)} />}
                          {confirmingNote === mark.id ? (
                            <Group gap={4} wrap="nowrap">
                              <Button size="compact-xs" color="red" data-danger loading={removeNote.isPending && removeNote.variables === mark.id} onClick={() => removeNote.mutate(mark.id)}>
                                Eliminar
                              </Button>
                              <Button size="compact-xs" variant="default" onClick={() => setConfirmingNote(null)}>
                                Conservar
                              </Button>
                            </Group>
                          ) : (
                            <ActionIcon size="sm" variant="subtle" color="gray" aria-label="Eliminar esta nota" onClick={() => setConfirmingNote(mark.id)}>
                              ×
                            </ActionIcon>
                          )}
                        </Group>
                        {(mark.reply || mark.status === 'done') && (
                          <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                            ↳ {mark.reply || 'hecho'}
                          </Text>
                        )}
                        {sending.resend(mark) && !locked && (
                          <Button size="compact-xs" variant="default" mt={6} loading={sending.send.isPending && Boolean(sending.send.variables?.some((sent) => sent.id === mark.id))} onClick={() => sending.send.mutate([mark])}>
                            Enviar de nuevo
                          </Button>
                        )}
                      </div>
                    ))}
                    <Group gap="xs" wrap="wrap" align="flex-start">
                      <div style={{ flex: 1, minWidth: 180 }}>
                        <SceneNote project={project.name} scene={scene.id} start={scene.start} end={scene.end} locked={locked} />
                      </div>
                      {liked ? (
                        <Button variant="default" aria-pressed title="Quitar «se ve bien»" loading={removeNote.isPending && removeNote.variables === liked.id} onClick={() => removeNote.mutate(liked.id)}>
                          👍 Te gustó
                        </Button>
                      ) : (
                        <Button variant="default" aria-label="Esta escena se ve bien" title={asked > 0 ? 'Primero atiende las notas de esta escena' : undefined} disabled={asked > 0} loading={like.isPending && like.variables?.id === scene.id} onClick={() => like.mutate(scene)}>
                          👍 Se ve bien
                        </Button>
                      )}
                    </Group>
                  </Stack>
                </Card>
              );
            })
          )}
        </Stack>
      </Group>

      {project.kind === 'footage' && valid && (
        <Card mt="lg">
          <Stack gap="sm">
            <Group justify="space-between" align="flex-start">
              <div>
                <Text fw={700}>Tu video de un vistazo</Text>
                <Text size="sm" c={glanceOld ? 'var(--cs-danger)' : 'dimmed'}>
                  {!glance.data
                    ? 'Una imagen cada pocos segundos, tal como se verá el video.'
                    : glanceOld
                      ? 'Estas imágenes son de una versión anterior del storyboard. Dibújalas de nuevo para actualizarlas.'
                      : `Una imagen cada ${glance.data.step} s, tal como se verá el video. Haz clic en una para ir a ese momento.`}
                </Text>
              </div>
              <Button size="compact-sm" variant="default" disabled={jobs.busy} loading={jobs.start.isPending && jobs.start.variables?.mode === 'strip'} onClick={() => jobs.start.mutate({ kind: 'frames', mode: 'strip' })}>
                {glance.data ? 'Dibujar de nuevo' : 'Dibujarlo'}
              </Button>
            </Group>
            {glance.isError && (
              <Text size="sm" c="red">
                No se pudieron cargar las imágenes.{' '}
                <Anchor component="button" type="button" size="sm" onClick={() => void glance.refetch()}>
                  Reintentar
                </Anchor>
              </Text>
            )}
            {glance.data && (
              <div className="cs-glance">
                {glance.data.frames.map((frame) => (
                  <button key={frame.t} type="button" title={`${frame.t.toFixed(1)} s`} onClick={() => player.current?.seek(frame.t)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={frame.url} alt={`El video en ${frame.t.toFixed(1)} s`} loading="lazy" />
                    <span>{frame.t.toFixed(1)} s</span>
                  </button>
                ))}
              </div>
            )}
          </Stack>
        </Card>
      )}

      <div className="cs-bar">
        <Group justify="space-between" wrap="wrap">
          <div style={{ minWidth: 0, flex: '1 1 260px' }}>
            {jobs.active ? (
              <Stack gap={6} maw={420}>
                <Text fw={600} truncate>
                  {jobWords(jobs.active)}
                </Text>
                <div className="cs-progress">
                  <i />
                </div>
                <Text size="xs" c="dimmed">
                  Esto puede tardar unos minutos. Puedes salir de esta página; sigue en marcha.
                </Text>
              </Stack>
            ) : marks.isError ? (
              <Group gap="sm">
                <Text fw={600}>No se pudieron cargar tus notas.</Text>
                <Button size="compact-sm" variant="default" onClick={() => void marks.refetch()}>
                  Reintentar
                </Button>
              </Group>
            ) : !valid ? (
              <Text fw={600}>Esperando a que tu agente corrija el storyboard.</Text>
            ) : failure ? (
              <Group gap="sm">
                <Text fw={600}>No se pudo hacer el video.</Text>
                <Button size="compact-sm" variant="default" onClick={() => void copyForAgent(failure)}>
                  Copiar el error para mi agente
                </Button>
              </Group>
            ) : waiting > 0 ? (
              <div role="status">
                <Text fw={600}>
                  {locked ? `${notesCount(waiting)} sin resolver.` : unsent.length > 0 ? `${notesCount(unsent.length)} por enviar.` : toSend.length > 0 ? 'Hay notas sin terminar. Envíalas de nuevo a Claude.' : made ? 'Tus notas están enviadas.' : ''}
                  {!made && ' Podrás aprobar cuando tus notas estén resueltas.'}
                </Text>
                <Text size="xs" c="dimmed">
                  {countStates(unresolved.map(sending.stateOf))}
                </Text>
              </div>
            ) : made ? (
              <Text fw={600}>Tu video está listo.</Text>
            ) : project.approval.approved ? (
              <Text fw={600}>
                Aprobado. Tu agente puede hacer el video, o pulsa el botón.{' '}
                <Anchor component="button" type="button" size="sm" c="dimmed" underline="always" onClick={() => withdraw.mutate()}>
                  Retirar la aprobación
                </Anchor>
              </Text>
            ) : (
              <Text fw={600}>{project.approval.state === 'changed' ? 'Esto cambió después de que lo aprobaste. ¿Estás conforme ahora?' : '¿Estás conforme con todas las escenas?'}</Text>
            )}
          </div>
          {toSend.length > 0 && !locked && (
            <Button size="md" w={{ base: '100%', sm: 'auto' }} loading={sending.send.isPending} onClick={() => sending.send.mutate(toSend)}>
              {unsent.length > 0 ? 'Enviar' : 'Enviar de nuevo'} {notesCount(toSend.length)} a Claude
            </Button>
          )}
          {(waiting === 0 || made) && (
            <Group gap="xs" wrap="nowrap" w={{ base: '100%', sm: 'auto' }}>
              <Button
                size="md"
                variant="default"
                visibleFrom="sm"
                disabled={!valid || makeBlocked || marks.isError}
                loading={approveAndMake.isPending && approveAndMake.variables === true}
                title="Un video a mitad de tamaño, más rápido de hacer: para una primera mirada."
                onClick={() => approveAndMake.mutate(true)}
              >
                {project.approval.approved ? 'Borrador rápido' : 'Aprobar y hacer un borrador rápido'}
              </Button>
              <Button size="md" variant={toSend.length > 0 && !locked ? 'default' : 'filled'} w={{ base: '100%', sm: 'auto' }} disabled={!valid || makeBlocked || marks.isError} loading={approveAndMake.isPending && approveAndMake.variables === false} onClick={() => approveAndMake.mutate(false)}>
                {made ? 'Hacerlo de nuevo' : project.approval.approved ? 'Hacer el video' : 'Aprobar y hacer el video'}
              </Button>
            </Group>
          )}
        </Group>
        <Presence name={project.name} notes={sending} />
      </div>

    </>
  );
}
