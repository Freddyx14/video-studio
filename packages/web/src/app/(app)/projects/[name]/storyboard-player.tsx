'use client';

import type { Project } from '@contentskills/api-schema';
import { Anchor, Button, Group, Skeleton, Slider, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { api, ApiError, unwrap } from '@/lib/api';
import { env } from '@/lib/env';

export interface PlayerHandle {
  /** Play from where a scene starts: "click a scene to watch it". `fallback` is used until the preview knows the scene. */
  watch(sceneId: string, fallback: number): void;
  /** Show one moment, without playing. */
  seek(seconds: number): void;
}
type Voice = 'none' | 'draft' | 'own' | 'recording';
const VOICE: Record<Voice, string> = {
  none: 'Aún sin voz · los tiempos son estimados',
  draft: '● Voz incluida (gratis)',
  own: '● Tu voz',
  recording: '● Tu grabación',
};
const SAFE_KEY = 'storyboard.safe';
const secs = (seconds: number) => seconds.toFixed(1);

/**
 * The storyboard played live, as on the open-source storyboard page: the picture the video is drawn from, with
 * the voice, the sound effects and the music, a scrubber, the scenes as a strip, and the app safe zones. The
 * picture and its sound run on the preview origin (static/storyboard-player.html); this draws what is around it.
 */
export function StoryboardPlayer({ project, fallback, onTime, ref }: { project: Project; fallback: ReactNode; onTime?: (seconds: number, sceneId: string | null) => void; ref?: Ref<PlayerHandle> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState<{ duration: number; voice: Voice; shots: { id: string; start: number; end: number }[] } | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [safe, setSafe] = useState(false);
  // A fresh link per revision: the player reads the storyboard once, when it loads.
  const link = useQuery({
    queryKey: ['projects', 'one', project.name, 'preview', project.revision],
    queryFn: () => unwrap(api.projects.preview({ params: { name: project.name } })),
    staleTime: 50 * 60 * 1000,
    retry: false,
  });
  const origin = env.previewUrl ? new URL(env.previewUrl).origin : '';
  const tell = (message: Record<string, unknown>) => frame.current?.contentWindow?.postMessage(message, origin);
  const notify = useRef(onTime);
  notify.current = onTime;
  const shotsNow = useRef<{ id: string; start: number; end: number }[]>([]);

  useEffect(() => {
    setReady(null);
    setFailed(null);
    setPlaying(false);
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { storyboard?: boolean; ready?: boolean; duration?: number; voice?: Voice; shots?: { id: string; start: number; end: number }[]; t?: number; playing?: boolean; failed?: string } | null;
      if (!data?.storyboard) return;
      if (data.failed) setFailed(data.failed);
      if (data.ready && typeof data.duration === 'number') {
        setReady({ duration: data.duration, voice: data.voice ?? 'none', shots: Array.isArray(data.shots) ? data.shots : [] });
        const remembered = globalThis.localStorage?.getItem(SAFE_KEY) === '1';
        setSafe(remembered);
        (event.source as Window).postMessage({ safe: remembered }, origin);
      }
      if (typeof data.t === 'number') {
        setTime(data.t);
        setPlaying(Boolean(data.playing));
        notify.current?.(data.t, shotsNow.current.find((shot) => data.t! >= shot.start - 0.001 && data.t! < shot.end)?.id ?? null);
      }
    };
    globalThis.addEventListener('message', onMessage);
    return () => globalThis.removeEventListener('message', onMessage);
  }, [origin, link.data?.url]);

  shotsNow.current = ready?.shots ?? [];
  const duration = ready?.duration ?? 0;
  const toggle = () => tell(playing ? { pause: true } : { play: true });
  useImperativeHandle(ref, () => ({ seek: (seconds) => tell({ seek: seconds }), watch: (sceneId, fallback) => tell({ seek: ready?.shots.find((shot) => shot.id === sceneId)?.start ?? fallback, play: true }) }));

  // Space plays, the arrows step: as on the open-source page.
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  keys.current = (event) => {
    const target = event.target as HTMLElement | null;
    if (!ready || event.metaKey || event.ctrlKey || event.altKey || (target && (/^(TEXTAREA|SELECT|INPUT)$/.test(target.tagName) || target.isContentEditable))) return;
    if (event.key === ' ' && target?.tagName !== 'BUTTON') {
      event.preventDefault();
      toggle();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      tell({ seek: Math.max(0, Math.min(duration, time + (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 1 : 1 / 30))) });
    }
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, []);

  // No preview service, it could not sign the browser in, the live picture did not load, or there is nothing to play
  // yet (no option of any scene is chosen): the still pictures are what there is.
  const nothingToPlay = ready !== null && ready.duration <= 0;
  if (link.isError || !env.previewUrl || failed || nothingToPlay) {
    const unavailable = !failed && (nothingToPlay || !env.previewUrl || (link.error instanceof ApiError && link.error.code === 'preview_unavailable'));
    return (
      <Stack gap="xs">
        {fallback}
        {!unavailable && (
          <Group gap="xs">
            <Text size="xs" c="red">
              {failed ?? 'No se pudo abrir la vista previa en vivo.'}
            </Text>
            {/* Clearing the failure draws the live picture again, from the start. */}
            <Anchor component="button" type="button" size="xs" onClick={() => (failed ? setFailed(null) : void link.refetch())}>
              Reintentar
            </Anchor>
          </Group>
        )}
      </Stack>
    );
  }
  const current = project.sections.find((section) => time >= section.start - 0.001 && time < section.end) ?? null;
  return (
    <Stack gap="xs">
      <div className="cs-phone">
        {link.isPending ? (
          <Skeleton h="100%" />
        ) : (
          <iframe
            ref={frame}
            key={link.data.url}
            src={`${link.data.url}&view=storyboard`}
            title="Vista previa en vivo del storyboard"
            allow="autoplay"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
          />
        )}
      </div>
      <Group gap="xs" wrap="nowrap">
        <Button size="compact-sm" variant="default" w={110} disabled={!ready} onClick={toggle}>
          {playing ? '❚❚ Pausa' : '▶ Reproducir'}
        </Button>
        <Slider aria-label="Moverte por el video" style={{ flex: 1 }} size="sm" min={0} max={Math.max(0.1, duration)} step={0.05} value={Math.min(time, duration)} label={null} disabled={!ready} onChange={(value) => tell({ seek: value })} />
      </Group>
      {ready && project.sections.length > 1 && (
        <div className="cs-strip" role="group" aria-label="Las escenas, en orden">
          {project.sections.map((section, index) => (
            <button
              key={section.id}
              type="button"
              style={{ flex: `${Math.max(0.01, section.end - section.start)} 0 0` }}
              data-current={section.id === current?.id || undefined}
              title={`Escena ${index + 1}: ${section.title}`}
              onClick={() => tell({ seek: section.start, play: true })}
            >
              {index + 1}
            </button>
          ))}
          <i style={{ left: `${duration ? Math.min(100, (time / duration) * 100) : 0}%` }} />
        </div>
      )}
      <Group justify="space-between" gap="xs">
        <Text className="cs-count" size="xs">
          {secs(time)} / {secs(duration)} s
        </Text>
        {ready && (
          <Text size="xs" c="dimmed">
            {VOICE[ready.voice]}
          </Text>
        )}
      </Group>
      <Group gap="xs">
        <Text size="xs" c="dimmed" visibleFrom="sm">
          Espacio reproduce · ← → avanza un paso · haz clic en una escena para verla
        </Text>
        <Anchor
          component="button"
          type="button"
          size="xs"
          aria-pressed={safe}
          onClick={() => {
            tell({ safe: !safe });
            globalThis.localStorage?.setItem(SAFE_KEY, safe ? '' : '1');
            setSafe(!safe);
          }}
        >
          {safe ? 'Ocultar las capas de las apps' : 'Mostrar dónde las apps tapan el video'}
        </Anchor>
      </Group>
    </Stack>
  );
}
