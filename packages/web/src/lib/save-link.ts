/**
 * A file's link, made to save the file under `name` instead of opening it. Files are on another address than the app,
 * where a link's own `download` attribute is ignored, so the storage is asked to send it as a download.
 */
export const saveLink = (url: string, name: string) => `${url}${url.includes('?') ? '&' : '?'}download=${encodeURIComponent(name)}`;
