import { Type } from 'typebox';
import { defineRoute } from '../route';

export const system = {
  health: defineRoute({
    method: 'GET',
    path: '/health',
    auth: 'public',
    summary: 'Liveness check',
    tags: ['system'],
    response: Type.Object({
      status: Type.Literal('ok'),
      version: Type.String(),
    }),
  }),
};
