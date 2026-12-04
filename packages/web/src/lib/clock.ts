/** A moment in a video as the review page writes it: minutes, seconds and tenths ("0:12.5"). */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;

/** A date and time as every page writes it: "Dec 3, 2026, 5:45 PM". */
export const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
