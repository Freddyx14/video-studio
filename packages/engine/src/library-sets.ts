import type { Collection, LibraryItem } from '@contentskills/library';
import type { LibrarySets } from '../vendor/timeline.js';

/** Finds a theme or UI kit by the name a storyboard uses; built-in or the user's own. */
export type ThemeLookup = (slug: string) => Collection | undefined;

const everyItem = (collection: Collection, categoryId?: string): { category: string; item: LibraryItem }[] =>
  collection.categories
    .filter((category) => !categoryId || category.id === categoryId)
    .flatMap((category) => [...category.items, ...category.retired].map((item) => ({ category: category.id, item })));

const ids = (shared: Collection, categoryId: string) => everyItem(shared, categoryId).map(({ item }) => item.id);

/**
 * Everything a storyboard may reference in one theme: the theme's own catalogs,
 * the shared overlays every theme wears, and the effects shared by all themes.
 * Mirrors `readLibrary` in the open-source `pipeline/check.mjs`.
 */
export function librarySetsOf(theme: Collection, shared: Collection): LibrarySets {
  const sets: LibrarySets = { pieces: new Set(), captions: new Set(), effects: new Set(), transitions: new Set() };
  for (const { category, item } of [...everyItem(theme), ...everyItem(shared, 'overlays')]) {
    if (item.ref) sets.pieces.add(item.ref);
    if (category === 'captions') sets.captions.add(item.id);
    // Effects that change one frame at a time; the time-bending ones and the footage demos are not wired in.
    if (category === 'effects' && !['Time', 'On footage'].includes(item.group ?? '')) sets.effects.add(item.id);
    if (category === 'transitions') sets.transitions.add(item.id);
  }
  for (const category of ['signature', 'overlay-fx', 'element-fx', 'edit-fx']) {
    for (const id of ids(shared, category)) sets.effects.add(id);
  }
  return sets;
}

export const soundsOf = (shared: Collection) => new Set(ids(shared, 'sfx'));
export const musicOf = (shared: Collection) => ids(shared, 'music');

/** Pieces whose whole job is words on screen; captions already carry the words. */
export function wordPiecesOf(theme: Collection, shared: Collection): Set<string> {
  const words = new Set<string>();
  for (const { category, item } of [...everyItem(theme), ...everyItem(shared, 'overlays')]) {
    if (item.ref && (category === 'text' || ['Word', 'Labels', 'Type', 'Title cards'].includes(item.group ?? ''))) {
      words.add(item.ref);
    }
  }
  return words;
}

/** Pieces that may appear only so many times in one video (`maxPerVideo` in the catalog). */
export function pieceLimitsOf(theme: Collection, shared: Collection): Map<string, number> {
  const limits = new Map<string, number>();
  for (const { item } of [...everyItem(theme), ...everyItem(shared, 'overlays')]) {
    const max = item.extra?.maxPerVideo;
    if (item.ref && typeof max === 'number') limits.set(item.ref, max);
  }
  return limits;
}

/** Caption styles of a theme, and whether each has its own box or outline. */
export const captionStylesOf = (theme: Collection) =>
  everyItem(theme, 'captions').map(({ item }) => ({ id: item.id, backed: item.extra?.backed === true }));
