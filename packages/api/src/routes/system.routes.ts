import { ApiSpec } from '@contentskills/api-schema';
import type { FastifyInstance } from 'fastify';
import { route } from '../lib/route';

export function systemRoutes(app: FastifyInstance, options: { version: string }) {
  route(app, ApiSpec.system.health, async () => ({ status: 'ok' as const, version: options.version }));
}
