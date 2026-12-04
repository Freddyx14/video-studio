import { Type, type Static } from 'typebox';
import { defineRoute } from '../route';

const Loose = Type.Record(Type.String(), Type.Unknown());

export const Settings = Type.Object({
  /** What takes effect: the defaults with the user's own values laid over them. */
  merged: Loose,
  /** Only what the user has set. */
  own: Loose,
});
export type Settings = Static<typeof Settings>;

const StyleParams = Type.Object({ name: Type.String({ pattern: '^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$' }) });

export const settings = {
  get: defineRoute({
    method: 'GET',
    path: '/v1/settings',
    auth: 'user',
    summary: 'Your settings: who you are, loudness, captions, voice',
    tags: ['settings'],
    response: Settings,
  }),
  update: defineRoute({
    method: 'PUT',
    path: '/v1/settings',
    auth: 'user',
    summary: 'Replace your own settings. Keys you leave out fall back to the defaults.',
    tags: ['settings'],
    body: Type.Object({ own: Loose }, { additionalProperties: false }),
    response: Settings,
  }),
  getBrandBrief: defineRoute({
    method: 'GET',
    path: '/v1/brand-brief',
    auth: 'user',
    summary: 'Your brand brief: what you sell, who buys, your voice',
    tags: ['settings'],
    response: Type.Object({ brief: Type.Union([Type.String(), Type.Null()]) }),
  }),
  updateBrandBrief: defineRoute({
    method: 'PUT',
    path: '/v1/brand-brief',
    auth: 'user',
    summary: 'Replace or remove your brand brief',
    tags: ['settings'],
    body: Type.Object({ brief: Type.Union([Type.String({ maxLength: 20000 }), Type.Null()]) }, { additionalProperties: false }),
    response: Type.Object({ brief: Type.Union([Type.String(), Type.Null()]) }),
  }),
  getStyle: defineRoute({
    method: 'GET',
    path: '/v1/style',
    auth: 'user',
    summary: 'Your style profile: your look, laid over any theme',
    tags: ['settings'],
    response: Type.Object({ style: Type.Union([Loose, Type.Null()]) }),
  }),
  listStyles: defineRoute({
    method: 'GET',
    path: '/v1/styles',
    auth: 'user',
    summary: 'Your reference styles: looks measured from reels you like, kept by name',
    tags: ['settings'],
    response: Type.Object({ styles: Type.Record(Type.String(), Loose) }),
  }),
  saveNamedStyle: defineRoute({
    method: 'PUT',
    path: '/v1/styles/:name',
    auth: 'user',
    summary: 'Save a reference style under a name',
    tags: ['settings'],
    params: StyleParams,
    body: Type.Object({ style: Loose }, { additionalProperties: false }),
    response: Type.Object({ name: Type.String() }),
  }),
  deleteNamedStyle: defineRoute({
    method: 'DELETE',
    path: '/v1/styles/:name',
    auth: 'user',
    summary: 'Remove a reference style',
    tags: ['settings'],
    params: StyleParams,
    response: Type.Object({ deleted: Type.Literal(true) }),
  }),
  useStyle: defineRoute({
    method: 'POST',
    path: '/v1/styles/:name/use',
    auth: 'user',
    summary: 'Make a reference style your style profile, keeping what the profile has learnt',
    tags: ['settings'],
    params: StyleParams,
    response: Type.Object({ style: Loose }),
  }),
  updateStyle: defineRoute({
    method: 'PUT',
    path: '/v1/style',
    auth: 'user',
    summary: 'Replace or remove your style profile',
    tags: ['settings'],
    body: Type.Object({ style: Type.Union([Loose, Type.Null()]) }, { additionalProperties: false }),
    response: Type.Object({ style: Type.Union([Loose, Type.Null()]) }),
  }),
};
