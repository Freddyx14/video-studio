'use client';

import type { Job, Mark, Project } from '@contentskills/api-schema';
import { Button } from '@mantine/core';
import { useClipboard } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, unwrap } from '@/lib/api';
import { marksQuery, rememberMarks } from '@/lib/queries/marks';
import { canResend, isQuiet, noteStates, type NoteState } from './note-state';

const NO_MARKS: Mark[] = [];
const WAITING = 'notes-waiting';
const VIDEO_JOBS = ['make', 'patch', 'trim', 'undo'];

export const notesCount = (count: number) => `${count} ${count === 1 ? 'nota' : 'notas'}`;

function whyNotSent(error: Error): string {
  if (error instanceof ApiError && error.code === 'project_finished') return 'Este video está terminado. Reábrelo para enviar tus notas.';
  if (error instanceof ApiError && error.status === 404) return 'Una de esas notas ya no existe. Mira la lista y vuelve a enviarlas.';
  return 'No se perdió nada: sigue guardado. Vuelve a enviarlo en un momento.';
}

/** A project's notes, where each one is, whether an agent is there to receive them, and the way to send them. */
export function useNotes(project: Project, jobs: readonly Job[]) {
  const { name } = project;
  const queryClient = useQueryClient();
  const query = useQuery(marksQuery(name));
  const marks = query.data?.marks ?? NO_MARKS;
  const listening = query.data?.listening ?? false;
  // Time passing is what makes a received note look stuck, so look at the clock now and then.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const videoBehind = (jobs.find((job) => VIDEO_JOBS.includes(job.kind) && job.finishedAt)?.revision ?? project.revision) < project.revision;
  const states = useMemo(() => noteStates(marks, jobs, videoBehind), [marks, jobs, videoBehind]);
  const quiet = isQuiet(marks, jobs, now);
  const stateOf = (mark: Mark): NoteState => states.get(mark.id) ?? 'todo';
  const asks = marks.filter((mark) => mark.kind !== 'keep');
  const waiting = asks.filter((mark) => stateOf(mark) === 'sent').length;
  // An agent that took the notes stops listening while it works on them, and listens again when it is done.
  const busy = !quiet && asks.some((mark) => ['received', 'editing'].includes(stateOf(mark)));

  const send = useMutation({
    // One at a time for a project, so a second press finds what the first one did.
    scope: { id: `send-notes:${name}` },
    networkMode: 'always',
    mutationFn: async (notes: Mark[]) => {
      const current = queryClient.getQueryData(marksQuery(name).queryKey)?.marks;
      const ids = notes
        .filter((note) => {
          const known = current?.find((mark) => mark.id === note.id);
          // Sent since the button was drawn, or done meanwhile: not again.
          return !known || (known.sentAt === note.sentAt && known.status !== 'done');
        })
        .map((note) => note.id);
      if (ids.length === 0) return null;
      const result = await unwrap(api.marks.send({ params: { name }, body: { ids } }));
      await rememberMarks(queryClient, name, result.marks, result.listening);
      return { count: ids.length, listening: result.listening };
    },
    onSuccess: (sent) => {
      if (!sent) return;
      const one = sent.count === 1;
      const title = one ? 'Nota enviada' : `${notesCount(sent.count)} enviadas`;
      notifications.hide(WAITING);
      if (sent.listening) notifications.show({ title, message: `Claude está atento: ${one ? 'la recibe' : 'las recibe'} en unos segundos.` });
      else if (busy) notifications.show({ title, message: `Claude está trabajando en otras notas y ${one ? 'recibe esta' : 'recibe estas'} al terminar.` });
      // The page has a box that says so (Presence). Where it is off screen, as on a phone, a message says it instead, and
      // stays until it is closed or the notes are received: missing it would leave them waiting.
      else
        setTimeout(() => {
          const box = document.querySelector('.cs-presence[data-waiting]')?.getBoundingClientRect();
          if (box && box.top >= 0 && box.bottom <= globalThis.innerHeight) return;
          notifications.show({ id: WAITING, title: `${title}. Falta avisarle a Claude`, message: <WakeUp name={name} />, autoClose: false });
        }, 150);
    },
    onError: (error) => notifications.show({ color: 'red', title: 'No se pudo enviar', message: whyNotSent(error), autoClose: 10_000 }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: marksQuery(name).queryKey }),
  });

  // The agent works on the text it received, so a change to that note is a note of its own. The API says so (409) when the
  // agent received it after this page last looked.
  const change = useMutation({
    mutationFn: async ({ mark, note }: { mark: Mark; note: string }) => {
      const asNew = async () => {
        const { ref, section, start, end, kind, stage, shots } = mark;
        return { saved: await unwrap(api.marks.add({ params: { name }, body: { note, ref, section, start, end, kind, stage, shots } })), isNew: true };
      };
      if (mark.status === 'in-progress' && mark.receivedAt) return asNew();
      try {
        return { saved: await unwrap(api.marks.update({ params: { name, id: mark.id }, body: { note } })), isNew: false };
      } catch (error) {
        if (error instanceof ApiError && error.code === 'mark_received') return asNew();
        throw error;
      }
    },
    onSuccess: async ({ saved, isNew }) => {
      if (isNew) notifications.show({ message: 'Claude ya tenía esa nota. Tu cambio quedó como una nota nueva, en Pendientes.' });
      await rememberMarks(queryClient, name, [saved]);
    },
    onError: (error) => notifications.show({ color: 'red', title: 'No se pudo guardar el cambio', message: error.message }),
    onSettled: () => {
      changing.current = false;
      void queryClient.invalidateQueries({ queryKey: marksQuery(name).queryKey });
    },
  });
  const changing = useRef(false);
  /** Saves a note's new text, then calls `done`. A second press while it is being saved does nothing. */
  const changeText = (mark: Mark, note: string, done: () => void) => {
    if (changing.current) return;
    if (note === mark.note) return done();
    changing.current = true;
    change.mutate({ mark, note }, { onSuccess: done });
  };

  const locked = Boolean(project.finishedAt);
  const attended = locked || (query.isSuccess && (listening || waiting === 0));
  useEffect(() => {
    if (attended) notifications.hide(WAITING);
  }, [attended]);
  useEffect(() => () => void notifications.hide(WAITING), []);

  return {
    query,
    marks,
    stateOf,
    resend: (mark: Mark) => canResend(stateOf(mark), quiet),
    send,
    changeText,
    changingText: (mark: Mark) => change.isPending && change.variables.mark.id === mark.id,
    locked,
    listening,
    busy,
    waiting,
    unresolved: asks.filter((mark) => mark.status !== 'done').length,
  };
}
export type ProjectNotes = ReturnType<typeof useNotes>;

// Each state has its own mark, so the list reads at a glance: a dot, a quiet label, one that turns, a tick, a warning.
const STATE: Record<NoteState, { label: string; tone: string; mark: string | null }> = {
  todo: { label: 'Pendiente', tone: 'plain', mark: null },
  sent: { label: 'Enviada', tone: 'wait', mark: null },
  received: { label: 'Claude la recibió', tone: 'wait', mark: '✓' },
  editing: { label: 'Editando', tone: 'run', mark: null },
  saved: { label: 'Aún no está en el video', tone: 'wait', mark: null },
  ready: { label: 'Lista para revisar', tone: 'ok', mark: '✓' },
  failed: { label: 'Falló', tone: 'fail', mark: '⚠' },
};

export function NoteStatus({ state }: { state: NoteState }) {
  const shown = STATE[state];
  if (state === 'todo') return <span className="cs-status">{shown.label}</span>;
  return (
    <span className="cs-pill" data-tone={shown.tone}>
      {state === 'editing' && <i className="cs-spin" aria-hidden />}
      {shown.mark && <span aria-hidden>{shown.mark} </span>}
      {shown.label}
    </span>
  );
}

/** The one thing to do when no chat is listening: a sentence to write there, with a button to copy it. */
function WakeUp({ name }: { name: string }) {
  const clipboard = useClipboard({ timeout: 2500 });
  const sentence = `lee mis notas de ${name}`;
  return (
    <>
      Claude no está escuchando. Escribe <b>«{sentence}»</b> en tu chat.{' '}
      <Button size="compact-xs" variant="default" aria-label={clipboard.copied ? 'Frase copiada' : `Copiar la frase «${sentence}»`} onClick={() => clipboard.copy(sentence)}>
        {clipboard.copied ? 'Copiada ✓' : clipboard.error ? 'No se pudo copiar' : 'Copiar'}
      </Button>
    </>
  );
}

/** Whether Claude is there to receive the notes: a quiet line, and a box while sent notes wait for it. */
export function Presence({ name, notes }: { name: string; notes: ProjectNotes }) {
  const { listening, busy, waiting, unresolved, locked } = notes;
  const away = !listening && !busy;
  const shown = notes.query.isSuccess && (!away || unresolved > 0);
  if (locked) {
    return (
      <div role="status" className={unresolved > 0 ? 'cs-presence' : undefined}>
        {unresolved > 0 && 'El video está terminado. Para que Claude reciba tus notas, pulsa «Reabrir video» en Revisión.'}
      </div>
    );
  }
  // Always on the page, so a screen reader hears it change.
  return (
    <div role="status" className={shown ? 'cs-presence' : undefined} data-on={!away || undefined} data-waiting={(shown && away && waiting > 0) || undefined}>
      {shown && (
        <>
          <i aria-hidden />
          <span>
            {listening ? (
              'Claude está atento'
            ) : busy ? (
              `Claude está trabajando en tus notas${waiting > 0 ? `. Al terminar recibe ${waiting === 1 ? 'la que falta' : 'las que faltan'}` : ''}`
            ) : (
              <>
                {waiting > 0 && <strong>{waiting === 1 ? 'Tu nota está enviada y espera a Claude.' : `Tus ${waiting} notas están enviadas y esperan a Claude.`} </strong>}
                <WakeUp name={name} />
              </>
            )}
          </span>
        </>
      )}
    </div>
  );
}
