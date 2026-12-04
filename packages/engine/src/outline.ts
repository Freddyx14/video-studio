import { lanesOf, sectionsOf, type Lane, type Section } from '../vendor/sections.js';
import { buildFootageTimeline, buildTimeline, type Storyboard } from '../vendor/timeline.js';

export interface Outline {
  /** Seconds, or null when it cannot be worked out yet. */
  duration: number | null;
  sections: Section[];
  /** What is on screen over time, row by row: graphics, layout, effects, transitions, sounds, captions, words. */
  lanes: Lane[];
}

const NOTHING: Outline = { duration: null, sections: [], lanes: [] };
const MAX_ITEMS = 600;

/**
 * How long the video is, where its sections fall and what is on screen when:
 * what the review page's timeline shows. Uses the same timeline code that draws
 * the video, with the voice's real timing and the words when there are any. A
 * storyboard that cannot be laid out yet has no outline rather than an error.
 */
export function outlineOf(storyboard: Storyboard, context: { voice?: unknown; words?: unknown[]; faces?: unknown } = {}): Outline {
  try {
    const footage = Boolean(storyboard.footage);
    if (!footage && (!Array.isArray(storyboard.shots) || storyboard.shots.length === 0)) return NOTHING;
    const timeline = footage ? buildFootageTimeline(storyboard, context.words ?? [], context.faces ?? null) : buildTimeline(storyboard, 'all', context.voice ?? null);
    const duration = typeof timeline.duration === 'number' ? timeline.duration : null;
    const sections = footage ? sectionsOf(storyboard, { words: context.words ?? [] }) : sectionsOf(storyboard, { timeline });
    let lanes: Lane[] = [];
    try {
      lanes = lanesOf(storyboard, timeline).map((lane) => ({
        id: lane.id,
        label: lane.label,
        items: lane.items.slice(0, MAX_ITEMS).map(({ start, end, label, detail }) => ({ start, end, label: String(label), ...(detail ? { detail: String(detail) } : {}) })),
      }));
    } catch {
      // The rows are a convenience: a storyboard odd enough to break them still has its sections.
    }
    return { duration, sections, lanes };
  } catch {
    return NOTHING;
  }
}
