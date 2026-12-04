import { Type, type Static } from 'typebox';
import { Timestamp, Uuid } from '../common';
import { defineRoute } from '../route';

export const ApiKey = Type.Object({
  id: Uuid,
  name: Type.String(),
  /** The first characters of the key, to tell keys apart. */
  prefix: Type.String(),
  lastUsedAt: Type.Union([Timestamp, Type.Null()]),
  createdAt: Timestamp,
});
export type ApiKey = Static<typeof ApiKey>;

// Keys act as the user, so only the user in the web app may make or revoke them.
export const apiKeys = {
  list: defineRoute({
    method: 'GET',
    path: '/v1/api-keys',
    auth: 'session',
    summary: 'Your API keys',
    tags: ['api-keys'],
    response: Type.Object({ keys: Type.Array(ApiKey) }),
  }),
  create: defineRoute({
    method: 'POST',
    path: '/v1/api-keys',
    auth: 'session',
    summary: 'Create an API key. The key itself is returned once.',
    tags: ['api-keys'],
    body: Type.Object({ name: Type.String({ minLength: 1, maxLength: 80 }) }, { additionalProperties: false }),
    response: Type.Object({ key: Type.String(), record: ApiKey }),
  }),
  revoke: defineRoute({
    method: 'DELETE',
    path: '/v1/api-keys/:id',
    auth: 'session',
    summary: 'Revoke an API key',
    tags: ['api-keys'],
    params: Type.Object({ id: Uuid }),
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
};
