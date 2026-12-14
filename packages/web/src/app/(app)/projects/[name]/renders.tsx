'use client';

import { when } from '@/lib/clock';
import { saveLink } from '@/lib/save-link';
import type { Job, JobKind, Project } from '@contentskills/api-schema';
import { Alert, Anchor, Badge, Button, Card, Code, Group, Loader, ScrollArea, SimpleGrid, Skeleton, Stack, Text, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadError } from '@/components/query-state';
import { api, unwrap } from '@/lib/api';
import { projectKeys } from '@/lib/queries/projects';
import { isActive, jobKeys, jobsQuery } from '@/lib/queries/jobs';

const KIND: Record<JobKind, string> = {
  stills: 'Imágenes de las escenas',
  sketch: 'Hoja del storyboard',
  make: 'Video',
  cut: 'Limpieza de la toma',
  footage: 'Grabaciones preparadas',
  patch: 'Una escena rehecha',
  undo: 'Deshacer',
  trim: 'Recorte',
  voice: 'Locución',
  template: 'Armado desde una plantilla',
  clip: 'Imagen de una página web',
  style: 'Estilo tomado de un reel',
  preview: 'Vista previa de una escena',
  frames: 'Imágenes de las escenas',
  pace: 'Ritmo',
  lean: 'Borrador rápido',
  carousel: 'Carrusel',
  transcribe: 'Transcripción',
  qa: 'Control de calidad',
  combine: 'Video (solo unir)',
  trial: 'Prueba de tema',
  example: 'Ejemplo copiado',
};
const took = (job: Job) => {
  if (!job.startedAt || !job.finishedAt) return '';
  const seconds = Math.round((Date.parse(job.finishedAt) - Date.parse(job.startedAt)) / 1000);
  return seconds >= 60 ? `${Math.floor(seconds / 60)} min ${seconds % 60} s` : `${seconds} s`;
};

function Running({ job }: { job: Job }) {
  return (
    <Card>
      <Stack gap="xs">
        <Group gap="sm">
          <Loader size="xs" />
          <Text fw={700}>
            {KIND[job.kind]}: {job.status === 'queued' ? 'esperando su turno' : (job.step ?? 'trabajando')}
          </Text>
        </Group>
        {job.log && (
          <details>
            <Text component="summary" size="sm" c="dimmed" style={{ cursor: 'pointer' }}>
              Detalles para tu agente
            </Text>
            <ScrollArea.Autosize mah={160} mt={6}>
              <Code block style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {job.log.split('\n').slice(-8).join('\n')}
              </Code>
            </ScrollArea.Autosize>
          </details>
        )}
      </Stack>
    </Card>
  );
}

function Outputs({ job }: { job: Job }) {
  const video = job.outputs.find((file) => file.path === 'out/cut.mp4');
  const sheet = job.outputs.find((file) => file.path === 'out/qa.png');
  const pictures = job.outputs.filter((file) => file.contentType?.startsWith('image/') && file.path !== 'out/qa.png' && file.url);
  return (
    <Stack gap="sm">
      {video?.url && (
        <Group align="flex-start" gap="lg">
          <video src={video.url} controls playsInline preload="metadata" aria-label="El video terminado" style={{ width: 'min(320px, 100%)', aspectRatio: '9 / 16', background: 'var(--cs-media)', borderRadius: 10, border: '1px solid var(--cs-line)' }} />
          <Stack gap="xs">
            <Anchor href={saveLink(video.url, 'video.mp4')} download="video.mp4">
              Descargar el video
            </Anchor>
            {sheet?.url && (
              <Anchor href={sheet.url} target="_blank" rel="noreferrer">
                Abrir la imagen del control de calidad
              </Anchor>
            )}
          </Stack>
        </Group>
      )}
      {pictures.length > 0 && (
        <SimpleGrid cols={{ base: 2, sm: 3, md: 4, xl: 6 }}>
          {pictures.map((file) => (
            <a key={file.id} href={file.url!} target="_blank" rel="noreferrer" title={file.path}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={file.url!} alt={file.path.split('/').pop()} loading="lazy" style={{ width: '100%', borderRadius: 8, border: '1px solid var(--cs-line)', display: 'block' }} />
            </a>
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function Finished({ job }: { job: Job }) {
  const failed = job.status === 'failed';
  return (
    <Card>
      <Stack gap="sm">
        <Group justify="space-between">
          <Group gap="xs">
            <Text fw={700}>{KIND[job.kind]}</Text>
            <Badge variant="light" color={failed ? 'red' : 'green'}>
              {failed ? 'Falló' : 'Listo'}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed">
            {when(job.createdAt)} · versión {job.revision} del storyboard
            {took(job) ? ` · ${took(job)}` : ''}
          </Text>
        </Group>
        {failed && job.error && (
          <details>
            <Text component="summary" size="sm" c="dimmed" style={{ cursor: 'pointer' }}>
              Detalles para tu agente
            </Text>
            <ScrollArea.Autosize mah={220} mt={6}>
              <Code block style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {job.error}
              </Code>
            </ScrollArea.Autosize>
          </details>
        )}
        <Outputs job={job} />
      </Stack>
    </Card>
  );
}

export function Renders({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const jobs = useQuery(jobsQuery(project.name));
  const start = useMutation({
    mutationFn: (kind: JobKind) => unwrap(api.jobs.start({ params: { name: project.name }, body: { kind } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: jobKeys.list(project.name) }),
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
    // The first video changes how approval reads ("editing"), so refresh the project when a job is asked for.
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectKeys.one(project.name) }),
  });

  if (jobs.isPending) return <Skeleton h={160} />;
  if (jobs.isError) return <LoadError title="No se pudo cargar lo que se hizo" error={jobs.error} onRetry={() => jobs.refetch()} />;

  const active = jobs.data.find(isActive);
  const valid = project.check.problems.length === 0;
  const busy = Boolean(active) || start.isPending;
  const why = !valid ? 'Primero corrige los problemas del storyboard' : active ? 'Ya se está haciendo algo' : null;
  // A disabled button fires no events, so its tooltip would never show: it is marked disabled and its click is guarded.
  const button = (kind: JobKind, label: string, blocked: string | null = why) => (
    <Tooltip label={blocked} disabled={!blocked}>
      <Button
        variant="default"
        data-disabled={Boolean(blocked) || busy || undefined}
        aria-disabled={Boolean(blocked) || busy || undefined}
        loading={start.isPending && start.variables === kind}
        onClick={(event) => {
          if (blocked || busy) event.preventDefault();
          else start.mutate(kind);
        }}
      >
        {label}
      </Button>
    </Tooltip>
  );
  // Each kind's latest finished job; older ones were replaced by it.
  const latest = (['make', 'patch', 'trim', 'undo', 'stills', 'sketch', 'voice', 'template', 'preview', 'frames', 'clip', 'style', 'cut', 'footage'] as const)
    .map((kind) => jobs.data.find((job) => job.kind === kind && !isActive(job)))
    .filter((job): job is Job => Boolean(job));

  return (
    <Stack gap="md">
      <Group gap="xs">
        {button('make', project.madeAt ? 'Hacer el video de nuevo' : 'Hacer el video', why ?? (project.approval.approved ? null : 'Primero aprueba el storyboard'))}
        {project.kind === 'shots' && button('stills', 'Dibujar las escenas')}
        {button('sketch', 'Dibujar la hoja del storyboard')}
      </Group>
      {active && <Running job={active} />}
      {latest.length === 0 && !active ? (
        <Alert color="blue" title="Aún no se ha generado nada">
          Las imágenes de las escenas y la hoja del storyboard muestran cómo se verá y no necesitan aprobación. El video se hace cuando apruebas el storyboard.
        </Alert>
      ) : (
        latest.map((job) => <Finished key={job.id} job={job} />)
      )}
    </Stack>
  );
}
