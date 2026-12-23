'use client';

import type { Project } from '@contentskills/api-schema';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { itemsQuery } from '@/lib/queries/library';

type Item = Project['lanes'][number]['items'][number];

/** What is on the picture while a scene lasts, in plain words. Closed until asked for. `items` gives one row of the timeline within the scene. */
export function OnScreen({ theme, items }: { theme: string | null; items: (lane: string) => Item[] }) {
  const [open, setOpen] = useState(false);
  const pieces = [...new Set(items('graphics').map((item) => item.label))];
  // The library knows each graphic by a name a person understands. One it does not name is only counted.
  const categories = [...new Set(pieces.map((piece) => piece.split('/')[0] ?? ''))].filter(Boolean);
  const names = useQueries({ queries: categories.map((category) => ({ ...itemsQuery(theme ?? '', category, ''), enabled: open && theme !== null })) });
  const loading = names.some((query) => query.isLoading);
  const known = names.flatMap((query) => query.data?.items ?? []);
  const named = pieces.flatMap((piece) => known.find((item) => item.ref === piece)?.nameEs ?? []);
  const others = pieces.length - named.length;

  const captions = items('captions').some((item) => item.label !== 'hidden' && item.label !== 'none');
  const count = (lane: string, one: string, many: string) => {
    const found = items(lane).length;
    return found === 0 ? [] : [found === 1 ? one : `${found} ${many}`];
  };
  const lines = [
    ...named,
    ...(others > 0 ? [named.length > 0 ? (others === 1 ? 'Otro gráfico' : `Otros ${others} gráficos`) : others === 1 ? 'Un gráfico' : `${others} gráficos`] : []),
    ...(captions ? ['Subtítulos'] : []),
    ...count('zooms', 'Un acercamiento', 'acercamientos'),
    ...count('effects', 'Un efecto visual', 'efectos visuales'),
    ...count('transitions', 'Una transición', 'transiciones'),
    ...count('sounds', 'Un efecto de sonido', 'efectos de sonido'),
  ];
  return (
    <details className="cs-on-screen" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Qué hay en pantalla</summary>
      {loading ? (
        <p>Cargando…</p>
      ) : lines.length === 0 ? (
        <p>Solo el video, sin gráficos ni efectos.</p>
      ) : (
        <ul>
          {[...new Set(lines)].map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </details>
  );
}
