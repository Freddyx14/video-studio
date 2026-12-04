/**
 * An error whose message is safe to show the caller. Anything else that is
 * thrown is reported as a generic 500 and only logged.
 */
export class ClientError extends Error {
  constructor(
    readonly statusCode: number,
    /** Stable and machine-readable, for example `project_not_found`. */
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ClientError';
  }
}

export const unauthorized = (message = 'Sign in to continue.') =>
  new ClientError(401, 'unauthorized', message);
export const notFound = (what: string) =>
  new ClientError(404, 'not_found', `${what} was not found.`);
