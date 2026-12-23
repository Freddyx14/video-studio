'use client';

import type { LibraryItem } from '@contentskills/api-schema';
import { Card, Group, Stack, Text } from '@mantine/core';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { env } from '@/lib/env';
import { CopyRequest } from './copy-request';
import { displayName, groupName, splitDescription } from './library-copy';

/**
 * True while the element is on screen (or about to be). The open-source dashboard
 * draws a card's live preview only then, and frees it when it scrolls away: a
 * page of eighty WebGL scenes would not survive otherwise.
 */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { rootMargin: '200px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

const SAMPLE = () => `${env.previewUrl}/library/_shared/sample/clip.mp4`;

function Frame({ ratio, dark, children, innerRef }: { ratio: string; dark?: boolean; children?: ReactNode; innerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={innerRef} style={{ position: 'relative', width: '100%', aspectRatio: ratio, background: dark ? 'var(--cs-stage)' : 'var(--cs-media)', borderRadius: 12, overflow: 'hidden' }}>
      {children}
    </div>
  );
}
const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, objectFit: 'cover' } as const;

/** A video that plays only while it is on screen. */
function LoopVideo({ src, play }: { src: string; play: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!video.current) return;
    if (play) void video.current.play().catch(() => undefined);
    else video.current.pause();
  }, [play]);
  return <video ref={video} src={src} muted loop playsInline preload="metadata" style={fill} />;
}

/** The name on its own line, then its group: side by side, a long name was squeezed until it broke letter by letter. */
function Body({ item, shared }: { item: LibraryItem; shared?: boolean }) {
  const text = item.blurb ?? splitDescription(item.description).text;
  const label = [item.group && groupName(item.group), shared && 'Compartido'].filter(Boolean).join(' · ');
  return (
    <Stack gap={6}>
      <Text fw={600} style={{ overflowWrap: 'break-word' }}>
        {displayName(item)}
      </Text>
      {label && (
        <span className="cs-pill" data-tone="plain" style={{ alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </span>
      )}
      {text && (
        <Text size="sm" c="dimmed" lineClamp={3} style={{ overflowWrap: 'break-word' }}>
          {text}
        </Text>
      )}
    </Stack>
  );
}

const Clickable = ({ onOpen, children, innerRef }: { onOpen?: () => void; children: ReactNode; innerRef?: React.Ref<HTMLButtonElement & HTMLDivElement> }) =>
  onOpen ? (
    <Card ref={innerRef} component="button" type="button" onClick={onOpen} style={{ cursor: 'pointer', textAlign: 'left' }}>
      <Stack gap="xs">{children}</Stack>
    </Card>
  ) : (
    <Card ref={innerRef}>
      <Stack gap="xs">{children}</Stack>
    </Card>
  );

/** An effect, a transition or a set piece: its preview clip, looping while on screen. */
export function ClipCard({ item, onOpen }: { item: LibraryItem; onOpen: () => void }) {
  const [ref, inView] = useInView<HTMLButtonElement & HTMLDivElement>();
  return (
    <Clickable onOpen={onOpen} innerRef={ref}>
      <Frame ratio={item.extra?.portrait === false ? '470 / 450' : '9 / 16'} dark>
        {item.previewUrl ? (
          <LoopVideo src={item.previewUrl} play={inView} />
        ) : (
          <Text size="xs" c="dimmed" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            {item.group === 'Yours' ? 'Sin vista previa: se ve en un video que lo use' : 'Vista previa no disponible'}
          </Text>
        )}
      </Frame>
      <Body item={item} />
    </Clickable>
  );
}

/**
 * Where a live preview page is opened. A built-in theme's pages are public. A user's own theme is served only to
 * them, so its pages are opened through a link that first tells the preview service who is looking.
 */
export const PreviewStart = createContext<string | null>(null);
export function useLivePage() {
  const start = useContext(PreviewStart);
  return (path: string) => (start ? `${start}&to=${encodeURIComponent(path)}` : `${env.previewUrl}${path}`);
}

/** A piece drawn live by the open-source stage page; an overlay is shown over the sample footage, as it would be used. */
export function PieceCard({ theme, item, onOpen }: { theme: string; item: LibraryItem; onOpen: () => void }) {
  const [ref, inView] = useInView<HTMLButtonElement & HTMLDivElement>();
  const over = item.extra?.over === true;
  const tall = over || item.extra?.tall === true;
  const live = Boolean(env.previewUrl && item.ref);
  const page = useLivePage();
  return (
    <Clickable onOpen={onOpen} innerRef={ref}>
      {live && (
        <Frame ratio={tall ? '9 / 16' : '1'} dark={over}>
          {over && <LoopVideo src={SAMPLE()} play={inView} />}
          {inView && (
            <iframe
              src={page(`/library/_shared/stage.html?theme=${encodeURIComponent(theme)}&piece=${encodeURIComponent(item.ref!)}${over ? '&clear=1' : ''}`)}
              title={`Vista previa de ${displayName(item)}`}
              tabIndex={-1}
              style={{ ...fill, pointerEvents: 'none' }}
            />
          )}
        </Frame>
      )}
      <Body item={item} shared={item.extra?.shared === true} />
    </Clickable>
  );
}

/** A caption style, live over the sample footage. */
export function CaptionCard({ theme, item, onOpen }: { theme: string; item: LibraryItem; onOpen: () => void }) {
  const [ref, inView] = useInView<HTMLButtonElement & HTMLDivElement>();
  const page = useLivePage();
  return (
    <Clickable onOpen={onOpen} innerRef={ref}>
      {env.previewUrl && (
        <Frame ratio="9 / 16" dark>
          {inView && (
            <iframe
              src={page(`/embed/caption.html?theme=${encodeURIComponent(theme)}&style=${encodeURIComponent(item.id)}`)}
              title={`Estilo de subtítulo ${displayName(item)}`}
              tabIndex={-1}
              allow="autoplay"
              style={{ ...fill, pointerEvents: 'none' }}
            />
          )}
        </Frame>
      )}
      <Body item={item} />
    </Clickable>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** A voice: a sample to listen to, what it is, and the script it reads. */
export function VoiceCard({ item }: { item: LibraryItem }) {
  const extra = (item.extra ?? {}) as Record<string, unknown>;
  const facts = [extra.voice && `voz: ${String(extra.voice)}`, extra.model, extra.settings, typeof extra.seconds === 'number' && clock(extra.seconds), extra.wpm && `${String(extra.wpm)} palabras/min`].filter(Boolean).map(String);
  return (
    <Card>
      <Stack gap="xs">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Text fw={600}>{item.name}</Text>
          {typeof extra.provider === 'string' && (
            <span className="cs-pill" data-tone="plain" style={{ flexShrink: 0 }}>
              {extra.provider}
            </span>
          )}
        </Group>
        {item.previewUrl && <audio src={item.previewUrl} controls preload="none" aria-label={`Muestra de ${item.name}`} style={{ width: '100%' }} />}
        {facts.length > 0 && (
          <Group gap={6}>
            {facts.map((fact) => (
              <span key={fact} className="cs-pill" data-tone="plain">
                {fact}
              </span>
            ))}
          </Group>
        )}
        {item.description && (
          <Text size="sm" c="dimmed">
            {item.description}
          </Text>
        )}
        {typeof extra.script === 'string' && (
          <Text size="sm" fs="italic" c="dimmed" style={{ borderLeft: '2px solid var(--cs-line)', paddingLeft: 10 }}>
            {extra.script}
          </Text>
        )}
      </Stack>
    </Card>
  );
}

/** A sound effect or a music bed: something to listen to. */
export function SoundCard({ item, request }: { item: LibraryItem; request: string }) {
  return (
    <Card>
      <Stack gap="xs">
        <Body item={item} />
        {item.previewUrl && <audio src={item.previewUrl} controls preload="none" aria-label={displayName(item)} style={{ width: '100%' }} />}
        <CopyRequest value={request} small />
      </Stack>
    </Card>
  );
}

/** A painted picture a theme uses. */
export function PictureCard({ item, request }: { item: LibraryItem; request: string }) {
  return (
    <Card>
      <Stack gap="xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.previewUrl && <img src={item.previewUrl} alt={displayName(item)} loading="lazy" style={{ width: '100%', borderRadius: 12, display: 'block' }} />}
        <Body item={item} />
        <CopyRequest value={request} small />
      </Stack>
    </Card>
  );
}

/** Which card draws an item: by what there is to show for it. */
export function kindOf(category: string, item: LibraryItem): 'caption' | 'font' | 'voice' | 'clip' | 'sound' | 'picture' | 'piece' {
  if (category === 'captions') return 'caption';
  if (category === 'fonts') return 'font';
  if (category === 'voiceover') return 'voice';
  const path = (item.previewUrl ?? '').split('?')[0]!.toLowerCase();
  if (/\.(mp4|webm|mov)$/.test(path) || ['effects', 'transitions', 'moments', 'signature', 'element-fx', 'overlay-fx', 'edit-fx'].includes(category)) return 'clip';
  if (/\.(wav|mp3|ogg|m4a)$/.test(path)) return 'sound';
  if (/\.(jpe?g|png|webp|gif)$/.test(path)) return 'picture';
  return 'piece';
}
