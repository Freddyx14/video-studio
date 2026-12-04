import type { ApiClient, ApiResult, ApiSpec } from '@contentskills/api-schema';
import type { Static, TObject } from 'typebox';

export interface ToolContext {
  /** The API, called as the connected user. */
  api: ApiClient<ApiSpec>;
  /** Address of the web app, for links the user is sent to. */
  webUrl: string;
}

/** Thrown by a tool to tell the model what went wrong, in words it can act on. */
export class ToolError extends Error {}

export interface Tool<I extends TObject = TObject> {
  /** Snake case, prefixed `contentskills_`. */
  name: string;
  title: string;
  /** Read by the model when it decides whether to call the tool. */
  description: string;
  input: I;
  /** True when the tool changes nothing. */
  readOnly: boolean;
  /** True when the tool deletes or overwrites something that cannot be brought back. */
  destructive?: boolean;
  run(input: Static<I>, context: ToolContext): Promise<unknown>;
}

export const defineTool = <I extends TObject>(tool: Tool<I>): Tool<I> => tool;

/** Returns the data of a successful API call, or throws a `ToolError`. */
export function unwrap<T>(result: ApiResult<T>): T {
  if (result.ok) return result.data;
  throw new ToolError(`${result.error.message} (${result.error.code})`);
}
