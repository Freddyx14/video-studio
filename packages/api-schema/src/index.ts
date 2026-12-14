import { apiKeys } from './modules/api-keys';
import { files } from './modules/files';
import { jobs } from './modules/jobs';
import { library } from './modules/library';
import { marks } from './modules/marks';
import { brand } from './modules/brand';
import { me } from './modules/me';
import { music } from './modules/music';
import { projects } from './modules/projects';
import { secrets } from './modules/secrets';
import { settings } from './modules/settings';
import { system } from './modules/system';
import type { Spec } from './route';

/** Every endpoint the API serves, one module per file under `modules/`. */
export const ApiSpec = { system, me, apiKeys, library, projects, files, jobs, marks, settings, secrets, music, brand } as const satisfies Spec;
export type ApiSpec = typeof ApiSpec;

export { ErrorResponse } from './common';
export { LibraryItem, Template, ThemeDetail, ThemeFile, ThemeManifest, ThemeSummary } from './modules/library';
export { ApiKey } from './modules/api-keys';
export { ProjectFile, UploadTarget } from './modules/files';
export { Job, JobKind } from './modules/jobs';
export { Mark, MarkKind, MarkStage, MarkStatus } from './modules/marks';
export { User } from './modules/me';
export { BrandFile, CarouselJob, StudioData } from './modules/brand';
export { MusicBed } from './modules/music';
export { Settings } from './modules/settings';
export { Approval, CheckResult, Project, ProjectName, ProjectRevision, ProjectSummary, Section } from './modules/projects';
export {
  buildUrl,
  createApiClient,
  type ApiClient,
  type ApiClientOptions,
  type ApiResult,
} from './client';
export {
  defineRoute,
  type HttpMethod,
  type ModuleSpec,
  type RouteInput,
  type RouteOutput,
  type RouteSpec,
  type Spec,
} from './route';
export { PRODUCT_NAME } from './product';
