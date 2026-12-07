'use client';

import type { Job, Mark, Project } from '@contentskills/api-schema';
import { ActionIcon, Button, Group, Menu, Text, Textarea, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, unwrap } from '@/lib/api';
import { clock } from '@/lib/clock';
import { allNotesRequest, handToAgent, noteRequest } from './agent-request';
import { marksQuery, Shots } from './notes';

type Section = Project['sections'][number];

/** What one instruction is doing: saved for later, handed over but not picked up, with the agent, back from the agent, or stuck. */
export type EditState = 'todo' | 'sent' | 'editing' | 'saved' | 'ready' | 'failed';

// Each state has its own colour and mark, so the list reads at a glance: grey, blue and turning, green tick, red warning.
const STATE: Record<EditState, { label: string; tone: string; mark: string | null }> = {
  todo: { label: 'To do', tone: 'plain', mark: null },
  sent: { label: 'Not picked up yet', tone: 'wait', mark: null },
  editing: { label: 'Editing', tone: 'run', mark: null },
  saved: { label: 'Not in the video yet', tone: 'wait', mark: null },
  ready: { label: 'Ready to review', tone: 'ok', mark: '✓' },
  failed: { label: 'Failed', tone: 'fail', mark: '⚠' },
};

/** A shot's short name: the part it plays ("Hook", "Demo") when the storyboard says, else its first words. */
export function shotName(section: Section): string {
  const raw = (section.job ?? '').trim() || section.title.split(/\s+/).slice(0, 2).join(' ');
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : 'Shot';
}

/**
 * Whether the agent has started on a note it was sent: a re-make of the note's shot (or of the whole video) was
 * started after the note was handed over. Agents write their reply only once the note is done, so without this a
 * shot already re-made would still read "Not picked up yet" while the agent checks it.
 */
export function workedOn(mark: Mark, jobs: readonly Job[]): boolean {
  if (mark.status !== 'in-progress') return false;
  const sent = Date.parse(mark.updatedAt);
  return jobs.some((job) => (job.kind === 'make' || ((job.kind === 'patch' || job.kind === 'preview') && job.section === mark.section)) && Date.parse(job.createdAt) >= sent);
}

/**
 * An instruction's state, from the note and the jobs on its shot. A note handed to the agent is "in-progress"
 * until the agent marks it done; a re-make of its shot that failed meanwhile shows as failed. Sending only copies
 * the request, so until a job runs on the shot, one has run on it since the note was sent (`worked`), or the agent
 * writes back, nothing is being edited: it is waiting.
 * A done note while the storyboard is newer than the video is in the storyboard only: there is nothing new to review yet.
 */
export function editState(mark: Mark, shot: 'working' | 'failed' | null, videoBehind = false, worked = false): EditState {
  if (mark.status === 'done') return shot === 'working' ? 'editing' : videoBehind ? 'saved' : 'ready';
  if (mark.status === 'in-progress') return shot === 'failed' ? 'failed' : shot === 'working' || mark.reply || worked ? 'editing' : 'sent';
  return shot === 'working' ? 'editing' : 'todo';
}

/** An instruction's state, drawn: "To do" is a dot and quiet words, the rest a coloured label with its mark. */
function Status({ state }: { state: EditState }) {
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

function EditRow({ project, mark, shot, state, showStatus, progress, footage, locked, onReview }: { project: string; mark: Mark; shot: Section | null; state: EditState; showStatus: boolean; progress: string; footage: boolean; locked: boolean; onReview: (mark: Mark) => void }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: marksQuery(project).queryKey });
  const fail = (error: Error) => notifications.show({ color: 'red', message: error.message });
  const update = useMutation({
    mutationFn: (body: { status?: Mark['status']; note?: string }) => unwrap(api.marks.update({ params: { name: project, id: mark.id }, body })),
    onSuccess: refresh,
    onError: fail,
  });
  // Running one instruction marks it as with the agent and copies the request for that note alone: the other to-dos stay as they are.
  const run = useMutation({
    mutationFn: () => unwrap(api.marks.update({ params: { name: project, id: mark.id }, body: { status: 'in-progress' } })),
    onSuccess: async (next) => {
      await refresh();
      await handToAgent(noteRequest(project, next, footage), state === 'failed' ? 'Retry' : 'This note');
    },
    onError: fail,
  });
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
              <Textarea aria-label="The instruction" autosize minRows={1} maxLength={2000} value={editing} onChange={(event) => setEditing(event.currentTarget.value)} style={{ flex: 1 }} />
              <Button
                size="compact-sm"
                variant="default"
                loading={update.isPending}
                disabled={!editing.trim()}
                onClick={() => update.mutate({ note: editing.trim() }, { onSuccess: () => setEditing(null) })}
              >
                Save
              </Button>
              <Button size="compact-sm" variant="default" onClick={() => setEditing(null)}>
                Cancel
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
                Remove this part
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
        <Group gap={6} wrap="nowrap" className="cs-edit-actions" data-keep={state !== 'todo' || undefined}>
          {showStatus && state !== 'todo' && <Status state={state} />}
          {state === 'failed' && !locked && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" loading={run.isPending} title="Copies the request for your agent again" onClick={() => run.mutate()}>
              Retry
            </Button>
          )}
          {state === 'sent' && !locked && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" loading={run.isPending} title="Nothing happens until your agent gets the request: copies it again to paste into your agent's chat" onClick={() => run.mutate()}>
              Copy again
            </Button>
          )}
          {state === 'editing' && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" title="What is happening to this instruction right now" onClick={() => notifications.show({ id: `progress-${mark.id}`, message: progress })}>
              Show progress
            </Button>
          )}
          {state === 'ready' && (
            <Button size="compact-xs" className="cs-b3 cs-ghost" variant="default" title="Play this part of the video to see the change" onClick={() => onReview(mark)}>
              Review change
            </Button>
          )}
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon size="sm" variant="subtle" color="gray" aria-label={`More for the instruction “${mark.note.slice(0, 40)}”`}>
                ⋯
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {state === 'todo' && !locked && <Menu.Item onClick={() => run.mutate()}>Send only this one</Menu.Item>}
              {state !== 'ready' && <Menu.Item onClick={() => setEditing(mark.note)}>Edit the text</Menu.Item>}
              <Menu.Item onClick={() => duplicate.mutate()}>Duplicate</Menu.Item>
              {state === 'ready' ? (
                <Menu.Item onClick={() => update.mutate({ status: 'open' })}>Not right yet: back to to-do</Menu.Item>
              ) : (
                <>
                  {state !== 'todo' && <Menu.Item onClick={() => update.mutate({ status: 'open' })}>Back to to-do</Menu.Item>}
                  <Menu.Item onClick={() => update.mutate({ status: 'done' })}>Mark as done</Menu.Item>
                </>
              )}
              <Menu.Divider />
              <Menu.Item c="red" onClick={() => remove.mutate()}>
                Delete
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
    </div>
  );
}

/**
 * Every instruction on the video, live: grouped by shot in the order of the timeline, each with its own state.
 * Choosing a shot elsewhere highlights its group; the whole list stays in view.
 */
export function Edits({
  project,
  marks,
  loading,
  failed,
  onRetry,
  selected,
  shotState,
  jobs = [],
  videoBehind = false,
  working,
  emphasis,
  onSelect,
  onReview,
}: {
  project: Project;
  marks: Mark[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  selected: string | null;
  shotState: (id: string) => 'working' | 'failed' | null;
  /** The project's jobs, newest first: a re-make started since a note was sent shows the agent has picked it up. */
  jobs?: readonly Job[];
  /** The storyboard has changed since the video on screen was made, so done notes are not in it yet. */
  videoBehind?: boolean;
  /** What the worker is doing right now, in a sentence, or null. */
  working: string | null;
  /** Nothing is being typed: sending the saved notes is the next step, so its button is the solid one. */
  emphasis: boolean;
  onSelect: (section: Section) => void;
  onReview: (mark: Mark) => void;
}) {
  const footage = project.kind === 'footage';
  const locked = Boolean(project.finishedAt);
  const home = (mark: Mark) => project.sections.find((section) => section.id === mark.section) ?? project.sections.find((section) => mark.start >= section.start - 0.001 && mark.start < section.end) ?? null;
  const states = new Map(marks.map((mark) => [mark.id, editState(mark, mark.section ? shotState(mark.section) : null, videoBehind, workedOn(mark, jobs))]));
  const count = (state: EditState) => marks.filter((mark) => states.get(mark.id) === state && mark.kind !== 'keep').length;
  const todo = count('todo');
  const summary = [
    [count('editing'), 'editing'],
    [count('sent'), 'not picked up yet'],
    [todo, 'to do'],
    [count('failed'), 'failed'],
    [count('saved'), 'not in the video yet'],
    [count('ready'), 'ready to review'],
  ]
    .filter(([n]) => Number(n) > 0)
    .map(([n, word]) => `${n} ${word}`)
    .join(' · ');
  // One button hands over everything that is waiting: the to-dos, and what was sent before but never picked up, so
  // one paste always covers all of it. The notes are marked as sent first; the request names them.
  const queryClient = useQueryClient();
  const pending = marks.filter((mark) => mark.kind !== 'keep' && ['todo', 'sent'].includes(states.get(mark.id) ?? ''));
  const send = useMutation({
    mutationFn: async () => {
      await Promise.all(pending.filter((mark) => mark.status === 'open').map((mark) => unwrap(api.marks.update({ params: { name: project.name, id: mark.id }, body: { status: 'in-progress' } }))));
      return pending.map((mark) => mark.id);
    },
    onSuccess: (ids) => handToAgent(allNotesRequest(project.name, ids, footage), `${ids.length} note${ids.length === 1 ? '' : 's'} for your agent`),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: marksQuery(project.name).queryKey }),
  });
  const groups = [
    ...project.sections.map((section, index) => ({ section, index, list: marks.filter((mark) => home(mark)?.id === section.id).sort((a, b) => a.start - b.start) })),
    { section: null, index: -1, list: marks.filter((mark) => !home(mark)) },
  ].filter((group) => group.list.length > 0);

  return (
    <div className="cs-edits">
      <div className="cs-edits-head">
        <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
          <div style={{ minWidth: 0 }}>
            <Text fw={700}>Edits</Text>
            <Text size="xs" c="dimmed">
              {summary || 'No instructions yet'}
              {todo > 0 && !locked && ' · Creates a new version.'}
            </Text>
          </div>
          {pending.length > 0 && !locked && (
            <Tooltip label="Copies one request for all of these notes. Paste it into your agent’s chat: nothing starts until you do. The current video is kept." multiline w={260}>
              <Button size="compact-sm" variant={emphasis && todo > 0 ? 'filled' : 'default'} className="cs-go cs-b2 cs-ghost" loading={send.isPending} onClick={() => send.mutate()}>
                {todo > 0 ? `Send ${pending.length} note${pending.length === 1 ? '' : 's'} to my agent` : 'Copy the request again'}
              </Button>
            </Tooltip>
          )}
        </Group>
        {working && (
          <div className="cs-edits-working" role="status">
            <i className="cs-spin" aria-hidden />
            {working}
          </div>
        )}
      </div>
      <div className="cs-edits-list" tabIndex={0} role="region" aria-label="Edits">
        {loading ? null : failed ? (
          <Group gap="sm" p="sm">
            <Text size="sm" c="red">
              Your edits could not be loaded.
            </Text>
            <Button size="compact-sm" variant="default" onClick={onRetry}>
              Try again
            </Button>
          </Group>
        ) : groups.length === 0 ? (
          <Text size="sm" c="dimmed" p="sm">
            Choose a shot, say what should change, then “Add note”. When your notes are in, send them all to your agent with one button here.
          </Text>
        ) : (
          groups.map(({ section, index, list }) => {
            const only = section && list.length === 1 ? list[0] : undefined;
            return (
            <div key={section?.id ?? '_'} className="cs-edits-group" data-current={(section && section.id === selected) || undefined}>
              {section ? (
                <button type="button" className="cs-edits-shot" onClick={() => onSelect(section)}>
                  <b>
                    Shot {index + 1} · {shotName(section)}
                  </b>
                  {/* The header counts the to-dos, so a row only names a state that is not "to do": beside the shot's name when it has one instruction, beside each when several. */}
                  {only && states.get(only.id) !== 'todo' && <Status state={states.get(only.id) ?? 'todo'} />}
                  <time>
                    {clock(section.start)} – {clock(section.end)}
                  </time>
                </button>
              ) : (
                <div className="cs-edits-shot">Whole video</div>
              )}
              {list.map((mark) => (
                <EditRow
                  key={mark.id}
                  project={project.name}
                  mark={mark}
                  shot={section}
                  showStatus={!only}
                  progress={working && section && shotState(section.id) === 'working' ? working : 'Your agent has this note. It turns to “Ready to review” here when the change is in. You can keep working on other shots.'}
                  state={states.get(mark.id) ?? 'todo'} footage={footage} locked={locked} onReview={onReview} />
              ))}
            </div>
            );
          })
        )}
      </div>
    </div>
  );
}
