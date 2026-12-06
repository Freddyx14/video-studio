import { useSyncExternalStore } from 'react';

/**
 * Whether the review editor is on screen, and what it offers the page's "more" menu. The editor wants the room:
 * while it is open the sidebar is put away by default and the page header is one slim row.
 */
export type ReviewFocus = { download: { url: string; name: string } | null; sheet: string | null };

let current: ReviewFocus | null = null;
const listeners = new Set<() => void>();

export function setReviewFocus(next: ReviewFocus | null) {
  current = next;
  for (const listener of listeners) listener();
}

export function useReviewFocus(): ReviewFocus | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
