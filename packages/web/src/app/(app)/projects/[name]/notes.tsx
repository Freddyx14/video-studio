'use client';

import type { Mark, Project } from '@contentskills/api-schema';
import { ActionIcon, Anchor, Button, Card, Group, NumberInput, SegmentedControl, Select, Skeleton, Stack, Text, Textarea, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { LoadError } from '@/components/query-state';
import { api, unwrap } from '@/lib/api';
import { clock } from '@/lib/clock';
import { marksQuery } from '@/lib/queries/marks';
import { NoteStatus, notesCount, Presence, useNotes, type ProjectNotes } from './send-notes';
import { useJobs } from './use-jobs';

/* eslint-disable @typescript-eslint/no-explicit-any */

const KINDS: { value: Mark['kind']; label: string }[] = [
  { value: 'change', label: 'Cambio' },
  { value: 'cut', label: 'Quitar esta parte' },
  { value: 'keep', label: 'Conservar esto' },
  { value: 'question', label: 'Pregunta' },
];

/** The screenshots attached to a note, read through the project's files. */
export function Shots({ project, paths, height = 72 }: { project: string; paths: string[]; height?: number }) {
  const files = useQuery({
    queryKey: ['projects', 'one', project, 'review-shots'],
    queryFn: async () => (await unwrap(api.files.list({ params: { name: project }, query: { prefix: 'review-shots/' } }))).files,
    staleTime: 30 * 60 * 1000,
  });
  const shown = (files.data ?? []).filter((file) => paths.includes(file.path) && file.url);
  if (shown.length === 0) return null;
  return (
    <Group gap={6}>
      {shown.map((file) => (
        <a key={file.id} href={file.url!} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={file.url!} alt="Captura adjunta a esta nota" style={{ height, borderRadius: 8, border: '1px solid var(--cs-line)', display: 'block' }} />
        </a>
      ))}
    </Group>
  );
}

const KIND_LABEL: Record<Mark['kind'], string> = { change: 'Cambio', cut: 'Quitar esta parte', keep: 'Conservar esto', question: 'Pregunta' };

export function NoteCard({ project, mark, notes, locked, onJump }: { project: string; mark: Mark; notes: ProjectNotes; locked: boolean; onJump?: (seconds: number) => void }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: marksQuery(project).queryKey });
  const fail = (error: Error) => notifications.show({ color: 'red', message: error.message });
  const setStatus = useMutation({
    mutationFn: (status: Mark['status']) => unwrap(api.marks.update({ params: { name: project, id: mark.id }, body: { status } })),
    onSuccess: refresh,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.marks.remove({ params: { name: project, id: mark.id } })),
    onSuccess: refresh,
    onError: fail,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const state = notes.stateOf(mark);
  const sendable = mark.kind !== 'keep' && !locked && (state === 'todo' || notes.resend(mark));
  // A note is two short lines: when and what to do with it, then what it says. Everything else shows only when there is something to show.
  return (
    <Card p="xs" px="sm">
      <Stack gap={4}>
        <Group justify="space-between" wrap="nowrap" gap={6}>
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            {onJump && mark.stage === 'video' ? (
              <Anchor component="button" type="button" size="xs" fw={600} className="cs-count" underline="hover" title="Mostrar este momento en el video" onClick={() => onJump(mark.start)} style={{ whiteSpace: 'nowrap' }}>
                {clock(mark.start)} – {clock(mark.end)}
              </Anchor>
            ) : (
              <Text size="xs" fw={600} className="cs-count" style={{ whiteSpace: 'nowrap' }}>
                {mark.stage === 'storyboard' ? `Escena ${mark.section || '—'}` : `${clock(mark.start)} – ${clock(mark.end)}`}
              </Text>
            )}
            {mark.kind !== 'keep' && <NoteStatus state={state} />}
            {mark.kind !== 'change' && (
              <span className="cs-pill" data-tone="plain">
                {KIND_LABEL[mark.kind]}
              </span>
            )}
            {/* The name the agent knows the note by, for when the user refers to it in chat. */}
            <Text size="xs" c="dimmed" title="Tu agente conoce esta nota por este nombre">
              {mark.id}
            </Text>
          </Group>
          {confirming ? (
            <Group gap={4} wrap="nowrap">
              <Button size="compact-xs" color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate()}>
                Eliminar
              </Button>
              <Button size="compact-xs" variant="default" onClick={() => setConfirming(false)}>
                Conservar
              </Button>
            </Group>
          ) : (
            <Group gap={0} wrap="nowrap">
              {mark.status === 'done' ? (
                <Tooltip label="Aún no está bien: reabrir">
                  <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Reabrir la nota ${mark.id}`} loading={setStatus.isPending} onClick={() => setStatus.mutate('open')}>
                    ↺
                  </ActionIcon>
                </Tooltip>
              ) : (
                <Tooltip label="Marcar como hecha">
                  <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Marcar la nota ${mark.id} como hecha`} loading={setStatus.isPending} onClick={() => setStatus.mutate('done')}>
                    ✓
                  </ActionIcon>
                </Tooltip>
              )}
              {sendable && (
                <Button size="compact-xs" variant="default" mx={4} aria-label={`${state === 'todo' ? 'Enviar' : 'Enviar de nuevo'} a Claude la nota ${mark.id}`} loading={notes.send.isPending && Boolean(notes.send.variables?.some((sent) => sent.id === mark.id))} onClick={() => notes.send.mutate([mark])}>
                  {state === 'todo' ? 'Enviar' : 'Enviar de nuevo'}
                </Button>
              )}
              {editing === null && mark.status !== 'done' && (
                <Tooltip label="Editar la nota">
                  <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Editar la nota ${mark.id}`} onClick={() => setEditing(mark.note)}>
                    ✎
                  </ActionIcon>
                </Tooltip>
              )}
              <Tooltip label="Eliminar la nota">
                <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Eliminar la nota ${mark.id}`} onClick={() => setConfirming(true)}>
                  ×
                </ActionIcon>
              </Tooltip>
            </Group>
          )}
        </Group>
        {editing === null ? (
          <Text size="sm" lh={1.35} style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
            {mark.note}
          </Text>
        ) : (
          <Group align="flex-end" gap="xs">
            <Textarea aria-label={`Nota ${mark.id}`} autosize minRows={1} maxLength={2000} value={editing} onChange={(event) => setEditing(event.currentTarget.value)} style={{ flex: 1 }} />
            <Button size="compact-sm" variant="default" loading={notes.changingText(mark)} disabled={!editing.trim()} onClick={() => notes.changeText(mark, editing.trim(), () => setEditing(null))}>
              Guardar
            </Button>
            <Button size="compact-sm" variant="default" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
          </Group>
        )}
        {mark.shots.length > 0 && <Shots project={project} paths={mark.shots} />}
        {mark.reply && (
          <Text size="sm" c="dimmed" className="cs-reply" style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
            {mark.reply}
          </Text>
        )}
      </Stack>
    </Card>
  );
}

/**
 * The user's notes on a project: on one scene before the video is made, on a
 * stretch of the video after. The agent reads them, makes the changes and replies.
 */
export function Notes({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const notes = useNotes(project, useJobs(project.name).list);
  const marks = notes.query;
  const { locked } = notes;
  const pending = notes.marks.filter((mark) => mark.kind !== 'keep' && notes.stateOf(mark) === 'todo');
  // Once a video exists the notes are about it; before that, about scenes.
  const made = project.madeAt !== null;
  const [stage, setStage] = useState<Mark['stage']>(made ? 'video' : 'storyboard');
  const [note, setNote] = useState('');
  const [kind, setKind] = useState<Mark['kind']>('change');
  const [scene, setScene] = useState<string | null>(null);
  const [start, setStart] = useState<number | string>(0);
  const [end, setEnd] = useState<number | string>(2);

  const storyboard = project.storyboard as Record<string, any>;
  const scenes: string[] = [
    ...(Array.isArray(storyboard.sections) ? storyboard.sections.map((section: any) => section?.id) : []),
    ...(Array.isArray(storyboard.shots) ? storyboard.shots.map((shot: any) => shot?.id) : []),
  ].filter((id): id is string => typeof id === 'string');

  const add = useMutation({
    mutationFn: () =>
      unwrap(
        api.marks.add({
          params: { name: project.name },
          body:
            stage === 'storyboard'
              ? { note, kind, stage, section: scene ?? '', start: 0, end: 1 }
              : { note, kind, stage, start: Number(start), end: Number(end) },
        }),
      ),
    onSuccess: async () => {
      setNote('');
      await queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey });
    },
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (note.trim()) add.mutate();
  }

  const rangeOk = stage === 'storyboard' || Number(end) > Number(start);
  return (
    <Stack gap="md" maw={820}>
      <Card>
        <form onSubmit={submit}>
          <Stack gap="sm">
            <Group justify="space-between">
              <Text fw={700}>Deja una nota</Text>
              <SegmentedControl
                size="xs"
                value={stage}
                onChange={(value) => setStage(value as Mark['stage'])}
                data={[
                  { value: 'storyboard', label: 'En una escena' },
                  { value: 'video', label: 'En el video' },
                ]}
              />
            </Group>
            <Group align="flex-end">
              {stage === 'storyboard' ? (
                <Select label="Escena" placeholder="Todo el storyboard" clearable searchable data={[...new Set(scenes)]} value={scene} onChange={setScene} w={220} />
              ) : (
                <>
                  <NumberInput label="Desde (segundos)" min={0} max={36000} decimalScale={1} step={0.5} value={start} onChange={setStart} w={140} />
                  <NumberInput label="Hasta (segundos)" min={0} max={36000} decimalScale={1} step={0.5} value={end} onChange={setEnd} w={140} error={rangeOk ? undefined : 'Debe ser después del inicio'} />
                </>
              )}
              <Select label="Tipo" data={KINDS} value={kind} onChange={(value) => value && setKind(value as Mark['kind'])} allowDeselect={false} w={140} />
            </Group>
            <Textarea label="¿Qué debería pasar?" placeholder="Haz más grande este gráfico" autosize minRows={2} maxLength={2000} value={note} onChange={(event) => setNote(event.currentTarget.value)} />
            <Group>
              <Button type="submit" loading={add.isPending} disabled={!note.trim() || !rangeOk}>
                Agregar nota
              </Button>
              <Text size="xs" c="dimmed">
                Se guarda como pendiente. Claude la recibe cuando la envías, y responde aquí.
              </Text>
            </Group>
          </Stack>
        </form>
      </Card>

      <Stack gap={8}>
        {pending.length > 0 && !locked && (
          <Button w="fit-content" loading={notes.send.isPending} onClick={() => notes.send.mutate(pending)}>
            Enviar {notesCount(pending.length)} a Claude
          </Button>
        )}
        <Presence name={project.name} notes={notes} />
      </Stack>

      {marks.isPending ? (
        <Skeleton h={100} />
      ) : marks.isError && notes.marks.length === 0 ? (
        <LoadError title="No se pudieron cargar las notas" error={marks.error} onRetry={() => marks.refetch()} />
      ) : notes.marks.length === 0 ? (
        <Text size="sm" c="dimmed">
          Aún no hay notas.
        </Text>
      ) : (
        [...notes.marks].reverse().map((mark) => <NoteCard key={mark.id} project={project.name} mark={mark} notes={notes} locked={locked} />)
      )}
    </Stack>
  );
}
