/** A moment in a video as the review page writes it: minutes, seconds and tenths ("0:12.5"). */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;

/** A date and time as every page writes it: "3 dic 2026, 17:45". */
export const when = (iso: string) => new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
