'use client';

import type { Mark, Project } from '@contentskills/api-schema';
import { ActionIcon, Button, Group, Menu, SegmentedControl, Skeleton, Text, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, unwrap } from '@/lib/api';
import { clock } from '@/lib/clock';
import { marksQuery } from '@/lib/queries/marks';
import { countStates, type NoteState } from './note-state';
import { Shots } from './notes';
import { NoteStatus, notesCount, Presence, type ProjectNotes } from './send-notes';

type Section = Project['sections'][number];

/** A shot's short name: the part it plays ("Hook", "Demo") when the storyboard says, else its first words. */
export function shotName(section: Section): string {
  const raw = (section.job ?? '').trim() || section.title.split(/\s+/).slice(0, 2).join(' ');
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : 'Escena';
}

function EditRow({ project, mark, shot, state, showStatus, progress, notes, locked, onReview }: { project: string; mark: Mark; shot: Section | null; state: NoteState; showStatus: boolean; progress: string; notes: ProjectNotes; locked: boolean; onReview: (mark: Mark) => void }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: marksQuery(project).queryKey });
  const fail = (error: Error) => notifications.show({ color: 'red', message: error.message });
  const update = useMutation({
    mutationFn: (body: { status: Mark['status'] }) => unwrap(api.marks.update({ params: { name: project, id: mark.id }, body })),
    onSuccess: refresh,
    onError: fail,
  });
  // Sending one note sends that one alone: the others stay as they are.
  const run = () => notes.send.mutate([mark]);
  const running = notes.send.isPending && Boolean(notes.send.variables?.some((sent) => sent.id === mark.id));
  const duplicate = useMutation({
    mutationFn: () => unwrap(api.marks.add({ params: { name: project }, body: { note: mark.note, kind: mark.kind, stage: mark.stage, section: mark.section, start: mark.start, end: mark.end, shots: mark.shots } })),
    onSuccess: refresh,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.marks.remove({ params: { name: project, id: mark.id } })),
    onSuccess: refresh,
    onError: fail,
  });
  const [editing, setEditing] = useState<string | null>(null);
  // The shot's heading gives the time once; an instruction says its own only when it is about a part of the shot.
  const narrower = !shot || mark.start > shot.start + 0.05 || mark.end < shot.end - 0.05;

  return (
    <div className="cs-edit-row" data-state={state}>
      {/* One line where it fits: what was asked for on the left, what can be done with it on the right. */}
      <Group justify="space-between" wrap="nowrap" gap={8} align="flex-start">
        <div style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
          {editing === null ? (
            <Text fz={15} fw={500} lh={1.4} style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
              {mark.note}
            </Text>
          ) : (
            <Group align="flex-end" gap="xs">
              <Textarea aria-label="El texto de la nota" autosize minRows={1} maxLength={2000} value={editing} onChange={(event) => setEditing(event.currentTarget.value)} style={{ flex: 1 }} />
              <Button
                size="compact-sm"
                variant="default"
                loading={notes.changingText(mark)}
                disabled={!editing.trim()}
                onClick={() => notes.changeText(mark, editing.trim(), () => setEditing(null))}
              >
                Guardar
              </Button>
              <Button size="compact-sm" variant="default" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
            </Group>
          )}
          {mark.shots.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <Shots project={project} paths={mark.shots} height={32} />
            </div>
          )}
          {mark.reply && (
            <Text size="xs" c="dimmed" className="cs-reply" mt={6} style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
              {mark.reply}
            </Text>
          )}
          {(mark.kind === 'cut' || narrower) && (
            <Group gap={6} mt={4}>
            {mark.kind === 'cut' && (
              <span className="cs-pill" data-tone="plain">
                Quitar esta parte
              </span>
            )}
            {narrower && (
              <Text size="xs" c="dimmed" className="cs-count">
                {clock(mark.start)} – {clock(mark.end)}
              </Text>
            )}
            </Group>
          )}
        </div>
        {showStatus && (
          <div style={{ paddingTop: 3 }}>
            <NoteStatus state={state} />
          </div>
        )}
        <Group gap={6} wrap="nowrap" className="cs-edit-actions" data-keep={state !== 'todo' || undefined}>
          {notes.resend(mark) && !locked && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" loading={running} title={state === 'failed' ? 'El cambio no se pudo hacer. Envíale la nota otra vez a Claude.' : 'Hace rato que no hay novedades. Envíale la nota otra vez a Claude.'} onClick={run}>
              Enviar de nuevo
            </Button>
          )}
          {state === 'editing' && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" title="Qué está pasando ahora con esta nota" onClick={() => notifications.show({ id: `progress-${mark.id}`, message: progress })}>
              Ver progreso
            </Button>
          )}
          {state === 'ready' && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" title="Reproduce esta parte del video para ver el cambio" onClick={() => onReview(mark)}>
              Revisar el cambio
            </Button>
          )}
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Más opciones para la nota «${mark.note.slice(0, 40)}»`}>
                ⋯
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {state === 'todo' && mark.kind !== 'keep' && !locked && <Menu.Item onClick={run}>Enviar solo esta</Menu.Item>}
              {['received', 'editing', 'failed'].includes(state) && !locked && <Menu.Item onClick={run}>Enviar de nuevo</Menu.Item>}
              {state !== 'ready' && <Menu.Item onClick={() => setEditing(mark.note)}>Editar el texto</Menu.Item>}
              <Menu.Item onClick={() => duplicate.mutate()}>Duplicar</Menu.Item>
              {state === 'ready' ? (
                <Menu.Item onClick={() => update.mutate({ status: 'open' })}>Aún no está bien: volver a pendientes</Menu.Item>
              ) : (
                <>
                  {state !== 'todo' && <Menu.Item onClick={() => update.mutate({ status: 'open' })}>Volver a pendientes</Menu.Item>}
                  <Menu.Item onClick={() => update.mutate({ status: 'done' })}>Marcar como hecha</Menu.Item>
                </>
              )}
              <Menu.Divider />
              <Menu.Item c="red" onClick={() => remove.mutate()}>
                Eliminar
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
    </div>
  );
}

/**
 * Every note on the video, live: grouped by shot in the order of the timeline, each with its own state.
 * Choosing a shot elsewhere highlights its group; the whole list stays in view.
 */
export function Edits({
  project,
  notes,
  selected,
  shotState,
  working,
  emphasis,
  onSelect,
  onReview,
}: {
  project: Project;
  notes: ProjectNotes;
  selected: string | null;
  shotState: (id: string) => 'working' | 'failed' | null;
  /** What the worker is doing right now, in a sentence, or null. */
  working: string | null;
  /** Nothing is being typed: sending the saved notes is the next step, so its button is the solid one. */
  emphasis: boolean;
  onSelect: (section: Section) => void;
  onReview: (mark: Mark) => void;
}) {
  const [filter, setFilter] = useState<'todo' | 'all'>('todo');
  const { query, stateOf, send, locked } = notes;
  const marks = notes.marks.filter((mark) => mark.stage === 'video');
  const asks = marks.filter((mark) => mark.kind !== 'keep');
  const pending = asks.filter((mark) => stateOf(mark) === 'todo');
  const answered = asks.filter((mark) => mark.status === 'done').length;
  const shown = filter === 'all' ? marks : marks.filter((mark) => mark.status !== 'done');
  const home = (mark: Mark) => project.sections.find((section) => section.id === mark.section) ?? project.sections.find((section) => mark.start >= section.start - 0.001 && mark.start < section.end) ?? null;
  const groups = [
    ...project.sections.map((section, index) => ({ section, index, list: shown.filter((mark) => home(mark)?.id === section.id).sort((a, b) => a.start - b.start) })),
    { section: null, index: -1, list: shown.filter((mark) => !home(mark)) },
  ].filter((group) => group.list.length > 0);

  return (
    <div className="cs-edits">
      <div className="cs-edits-head">
        <Group justify="space-between" gap="xs">
          <Text fw={700}>Notas</Text>
          <SegmentedControl
            size="xs"
            aria-label="Qué notas ver"
            value={filter}
            onChange={(value) => setFilter(value as 'todo' | 'all')}
            data={[
              { value: 'todo', label: 'Pendientes' },
              { value: 'all', label: 'Todas' },
            ]}
          />
        </Group>
        <Text size="xs" c="dimmed" role="status">
          {countStates(asks.map(stateOf))}
        </Text>
        {pending.length > 0 && !locked && (
          <Button variant={emphasis ? 'filled' : 'default'} className="cs-go cs-b2" w="fit-content" loading={send.isPending} title="Claude recibe tus notas en su chat y hace los cambios. El video actual se conserva." onClick={() => send.mutate(pending)}>
            Enviar {notesCount(pending.length)} a Claude
          </Button>
        )}
        <Presence name={project.name} notes={notes} />
        {working && (
          <div className="cs-edits-working" role="status">
            <i className="cs-spin" aria-hidden />
            {working}
          </div>
        )}
      </div>
      <div className="cs-edits-list" tabIndex={0} role="region" aria-label="Notas">
        {query.isPending ? (
          <Skeleton h={80} mt="sm" />
        ) : query.isError && marks.length === 0 ? (
          <Group gap="sm" p="sm">
            <Text size="sm" c="red">
              No se pudieron cargar tus notas.
            </Text>
            <Button size="compact-sm" variant="default" onClick={() => void query.refetch()}>
              Reintentar
            </Button>
          </Group>
        ) : groups.length === 0 ? (
          <Text size="sm" c="dimmed" p="sm">
            {marks.length === 0 ? 'Aún no hay notas. Pausa en un momento y escribe qué debería cambiar.' : 'No hay notas pendientes. Pausa en un momento y escribe qué debería cambiar.'}
          </Text>
        ) : (
          groups.map(({ section, index, list }) => {
            const only = section && list.length === 1 ? list[0] : undefined;
            return (
              <div key={section?.id ?? '_'} className="cs-edits-group" data-current={(section && section.id === selected) || undefined}>
                {section ? (
                  <button type="button" className="cs-edits-shot" onClick={() => onSelect(section)}>
                    <b>
                      Escena {index + 1} · {shotName(section)}
                    </b>
                    {/* Beside the shot's name when it has one note, beside each when several. */}
                    {only && only.kind !== 'keep' && <NoteStatus state={stateOf(only)} />}
                    <time>
                      {clock(section.start)} – {clock(section.end)}
                    </time>
                  </button>
                ) : (
                  <div className="cs-edits-shot">Todo el video</div>
                )}
                {list.map((mark) => (
                  <EditRow
                    key={mark.id}
                    project={project.name}
                    mark={mark}
                    shot={section}
                    showStatus={!only && mark.kind !== 'keep'}
                    progress={working && section && shotState(section.id) === 'working' ? working : 'Claude tiene esta nota. Aquí pasará a «Lista para revisar» cuando el cambio esté hecho. Puedes seguir trabajando en otras escenas.'}
                    state={stateOf(mark)}
                    notes={notes}
                    locked={locked}
                    onReview={onReview}
                  />
                ))}
              </div>
            );
          })
        )}
        {/* A note Claude finished leaves the pending ones: say where it went. */}
        {filter === 'todo' && answered > 0 && (
          <Button size="compact-sm" variant="default" m="sm" onClick={() => setFilter('all')}>
            {answered === 1 ? 'Ver 1 nota hecha' : `Ver ${answered} notas hechas`}
          </Button>
        )}
      </div>
    </div>
  );
}
