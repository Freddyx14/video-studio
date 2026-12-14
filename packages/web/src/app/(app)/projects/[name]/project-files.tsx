'use client';

import type { Project } from '@contentskills/api-schema';
import { ActionIcon, Anchor, Button, Card, Group, Skeleton, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { safeName, UploadButton } from '@/components/upload-button';
import { api, unwrap } from '@/lib/api';

const megabytes = (bytes: number | null) => (bytes === null ? '' : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const FOLDERS: { folder: 'raw' | 'assets' | 'voice'; group: string; label: string; hint: string; accept: string; max: number }[] = [
  { folder: 'raw', group: 'Grabaciones', label: 'Agregar una grabación tuya hablando', hint: 'Una toma sin editar para un video hablando a cámara', accept: 'video/*', max: 1500 },
  { folder: 'assets', group: 'Imágenes y clips', label: 'Agregar imágenes o clips', hint: 'Fotos, capturas, logos, b-roll, un reel de referencia', accept: 'image/*,video/*', max: 500 },
  { folder: 'voice', group: 'Locución', label: 'Agregar una locución', hint: 'Tu propia narración, para un video hecho desde un guion', accept: 'audio/*,video/*', max: 500 },
];

/**
 * The files the user gave this video: recordings, pictures and clips. In the open-source repo they are dropped
 * into the project's folder; here they are uploaded, by the user on this page or by their agent.
 */
export function ProjectFiles({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const key = ['projects', 'one', project.name, 'uploads'];
  const files = useQuery({
    queryKey: key,
    queryFn: async () => (await unwrap(api.files.list({ params: { name: project.name }, query: {} }))).files.filter((file) => /^(raw|assets|voice)\//.test(file.path)),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const [asking, setAsking] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(api.files.delete({ params: { name: project.name, id } })),
    onSuccess: refresh,
    onError: (error) => notifications.show({ color: 'red', message: error.message }),
  });

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed" maw={640}>
        Grabaciones, imágenes y clips para este video. Agrégalos aquí y luego dile a tu agente qué son («ya subí la toma, córtala y haz el video»).
      </Text>
      <Group gap="sm" align="flex-start">
        {FOLDERS.map(({ folder, label, hint, accept, max }) => (
          <Stack key={folder} gap={2}>
            <UploadButton
              accept={accept}
              maxMegabytes={max}
              begin={async (file) => {
                const { file: record, upload } = await unwrap(api.files.createUpload({ params: { name: project.name }, body: { path: `${folder}/${safeName(file.name)}`, contentType: file.type || 'application/octet-stream' } }));
                return { id: record.id, upload };
              }}
              confirm={(id) => unwrap(api.files.completeUpload({ params: { name: project.name, id } }))}
              onDone={() => void refresh()}
            >
              {label}
            </UploadButton>
            <Text size="xs" c="dimmed">
              {hint}
            </Text>
          </Stack>
        ))}
      </Group>
      {files.isPending ? (
        <Skeleton h={80} />
      ) : files.isError ? (
        <Text size="sm" c="red">
          No se pudieron cargar los archivos.{' '}
          <Anchor component="button" type="button" size="sm" onClick={() => void files.refetch()}>
            Reintentar
          </Anchor>
        </Text>
      ) : files.data.length === 0 ? (
        <Text size="sm" c="dimmed">
          Aún no has subido nada.
        </Text>
      ) : (
        // Grouped as they were added: recordings, pictures and clips, voiceover. A long group scrolls inside its card.
        <Stack gap="md">
          {FOLDERS.map(({ folder, group }) => {
            const inFolder = files.data.filter((file) => file.path.startsWith(`${folder}/`));
            if (inFolder.length === 0) return null;
            return (
              <div key={folder}>
                <div className="cs-kicker">
                  {group} · {inFolder.length}
                </div>
                <Card p="sm" mt={6} style={{ maxHeight: 360, overflowY: 'auto' }}>
                  <Stack gap={8}>
                    {inFolder.map((file) => (
                  <Group key={file.id} justify="space-between" wrap="nowrap" gap="sm">
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                      {file.url && /\.(png|jpe?g|webp|gif)$/i.test(file.path) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.url} alt="" loading="lazy" className="cs-file-thumb" />
                      ) : (
                        <span className="cs-file-thumb" aria-hidden>
                          {/\.(mp4|mov|webm|m4v)$/i.test(file.path) ? '▶' : /\.(wav|mp3|m4a)$/i.test(file.path) ? '♪' : '·'}
                        </span>
                      )}
                      <div style={{ minWidth: 0 }}>
                        {file.url ? (
                          <Anchor href={file.url} target="_blank" rel="noreferrer" size="sm" c="var(--cs-ink)" underline="hover" style={{ overflowWrap: 'anywhere' }} title={`Abrir ${file.path}`}>
                            {file.path.slice(file.path.indexOf('/') + 1)}
                          </Anchor>
                        ) : (
                          <Text size="sm" style={{ overflowWrap: 'anywhere' }}>
                            {file.path.slice(file.path.indexOf('/') + 1)}
                          </Text>
                        )}
                        <Text size="xs" c="dimmed">
                          {file.status === 'ready' ? megabytes(file.bytes) : 'La subida no terminó'}
                        </Text>
                      </div>
                    </Group>
                    {/* Removing a file cannot be taken back: ask once, in place. */}
                    {asking === file.id ? (
                      <Group gap={4} wrap="nowrap">
                        <Button size="compact-xs" color="red" data-danger loading={remove.isPending} onClick={() => remove.mutate(file.id)}>
                          Eliminar
                        </Button>
                        <Button size="compact-xs" variant="default" onClick={() => setAsking(null)}>
                          Conservar
                        </Button>
                      </Group>
                    ) : (
                      <ActionIcon variant="subtle" color="gray" aria-label={`Eliminar ${file.path}`} onClick={() => setAsking(file.id)}>
                        ×
                      </ActionIcon>
                    )}
                  </Group>
                    ))}
                  </Stack>
                </Card>
              </div>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
