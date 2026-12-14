'use client';

import type { Job, JobKind } from '@contentskills/api-schema';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { isActive, jobKeys, jobsQuery } from '@/lib/queries/jobs';
import { projectKeys } from '@/lib/queries/projects';

type StartInput = { kind: JobKind; cuts?: { start: number; end: number }[]; mode?: 'scenes' | 'strip'; change?: string; scale?: 0.5 | 1 };

/** A project's jobs, the one running now, and a way to start one. Shared by the storyboard and review screens. */
export function useJobs(name: string) {
  const queryClient = useQueryClient();
  const jobs = useQuery(jobsQuery(name));
  const start = useMutation({
    mutationFn: (input: StartInput) => unwrap(api.jobs.start({ params: { name }, body: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: jobKeys.list(name) }),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectKeys.one(name) }),
  });
  const list = jobs.data ?? [];
  const active = list.find(isActive) ?? null;
  const latest = (kind: JobKind): Job | null => list.find((job) => job.kind === kind && !isActive(job)) ?? null;
  return { list, active, latest, start, busy: Boolean(active) || start.isPending, loaded: jobs.isSuccess };
}

const WORDS: Record<JobKind, string> = {
  stills: 'Dibujando las escenas',
  sketch: 'Dibujando la hoja del storyboard',
  make: 'Haciendo el video',
  cut: 'Cortando la toma',
  footage: 'Preparando las grabaciones',
  patch: 'Rehaciendo una escena',
  undo: 'Deshaciendo el último cambio',
  trim: 'Recortando el video',
  voice: 'Ajustando la locución al guion',
  template: 'Armando desde la plantilla',
  clip: 'Capturando la página',
  style: 'Midiendo el reel',
  preview: 'Previsualizando una escena',
  frames: 'Dibujando las escenas',
  pace: 'Midiendo el ritmo',
  lean: 'Haciendo un borrador rápido',
  carousel: 'Dibujando un carrusel',
  transcribe: 'Transcribiendo',
  qa: 'Revisando la calidad',
  combine: 'Uniendo el video',
  trial: 'Escribiendo un storyboard de prueba',
  example: 'Copiando el ejemplo',
};

/** What a running job is doing, in a sentence. */
export const jobWords = (job: Job) => (job.status === 'queued' ? `${WORDS[job.kind]}: esperando su turno` : `${WORDS[job.kind]}${job.step ? `: ${job.step.toLowerCase()}` : ''}`);
