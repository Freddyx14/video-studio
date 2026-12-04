import { Type } from 'typebox';
import { defineRoute } from '../route';

/** Which of the user's own service keys are stored; never the keys themselves. */
const SecretStatus = Type.Object({
  elevenlabs: Type.Union([Type.Object({ hint: Type.String() }), Type.Null()]),
});

// The user's own keys: only the person, in the web app, may store or remove them.
export const secrets = {
  get: defineRoute({
    method: 'GET',
    path: '/v1/secrets',
    auth: 'session',
    summary: 'Which of your own service keys are stored',
    tags: ['secrets'],
    response: SecretStatus,
  }),
  setElevenLabs: defineRoute({
    method: 'PUT',
    path: '/v1/secrets/elevenlabs',
    auth: 'session',
    summary: 'Store your ElevenLabs key, for the paid voice',
    tags: ['secrets'],
    body: Type.Object({ value: Type.String({ minLength: 8, maxLength: 200, pattern: '^[\\x21-\\x7E]+$' }) }, { additionalProperties: false }),
    response: SecretStatus,
  }),
  removeElevenLabs: defineRoute({
    method: 'DELETE',
    path: '/v1/secrets/elevenlabs',
    auth: 'session',
    summary: 'Remove your ElevenLabs key',
    tags: ['secrets'],
    response: SecretStatus,
  }),
};
