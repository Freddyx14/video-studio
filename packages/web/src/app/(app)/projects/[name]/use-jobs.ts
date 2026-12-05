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
  stills: 'Drawing the scenes',
  sketch: 'Drawing the storyboard sheet',
  make: 'Making the video',
  cut: 'Cutting the take',
  footage: 'Preparing the footage',
  patch: 'Re-making one scene',
  undo: 'Undoing the last change',
  trim: 'Trimming the video',
  voice: 'Cutting the voiceover to the script',
  template: 'Building from the template',
  clip: 'Capturing the page',
  style: 'Measuring the reel',
  preview: 'Previewing one scene',
  frames: 'Drawing the scenes',
  pace: 'Measuring the pacing',
  lean: 'Making a quick draft',
  carousel: 'Drawing a carousel',
  transcribe: 'Transcribing',
  qa: 'Checking the quality',
  combine: 'Combining the video',
  trial: 'Writing a trial storyboard',
  example: 'Copying the example',
};

/** What a running job is doing, in a sentence. */
export const jobWords = (job: Job) => (job.status === 'queued' ? `${WORDS[job.kind]}: waiting its turn` : `${WORDS[job.kind]}${job.step ? `: ${job.step.toLowerCase()}` : ''}`);
