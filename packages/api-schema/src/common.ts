import { Type, type Static } from 'typebox';

/** The one shape every failed request returns. */
export const ErrorResponse = Type.Object({
  statusCode: Type.Integer(),
  /** Stable, machine-readable. Clients branch on this, never on `message`. */
  code: Type.String(),
  /** Written for a person; safe to show as-is. */
  message: Type.String(),
  reqId: Type.Optional(Type.String()),
});
export type ErrorResponse = Static<typeof ErrorResponse>;

export const Timestamp = Type.String({ format: 'date-time' });
export const Uuid = Type.String({ format: 'uuid' });
