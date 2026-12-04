/** Where a client sends the bytes of an upload, without them passing through the API. */
export interface UploadTarget {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

/**
 * Object storage for project files. The API signs links; the workers read and
 * write the objects themselves.
 */
export interface ObjectStorage {
  createUploadTarget(key: string, contentType: string): Promise<UploadTarget>;
  /** A link that reads the object for a limited time. */
  createDownloadUrl(key: string, expiresInSeconds: number): Promise<string>;
  /** The object's size in bytes, or null when it does not exist. */
  size(key: string): Promise<number | null>;
  /** The object's contents as text, or null when it does not exist. For small JSON files. */
  readText(key: string): Promise<string | null>;
  /** Writes the object to a local file. */
  downloadTo(key: string, file: string): Promise<void>;
  /** Stores text as an object, replacing any already there. For small authored files. */
  putText(key: string, text: string, contentType: string): Promise<void>;
  /** Uploads a local file, replacing any object already there. */
  uploadFrom(key: string, file: string, contentType: string): Promise<void>;
  /** Copies one object to another key, replacing what is there. */
  copy(from: string, to: string): Promise<void>;
  remove(keys: string[]): Promise<void>;
}

/** Objects are grouped by owner then project, so a project's files can be listed or removed together. */
export const storageKey = (ownerId: string, projectId: string, path: string) =>
  `users/${ownerId}/projects/${projectId}/${path}`;
