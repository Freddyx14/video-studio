import type { Metadata } from 'next';
import { env } from '@/lib/env';
import { Settings } from './settings';

export const metadata: Metadata = { title: 'Connect and settings' };

/**
 * A name of this site's own for the connection the connect command adds, or none.
 *
 * An agent keeps one connection per name, and "contentskills" is the name this repository's agent files (.mcp.json
 * and the others) give the connection to the service on the user's own computer. A hosted site that hands out the
 * same name takes that connection's place for anyone who runs the command inside a checkout, so a hosted site may
 * set MCP_CONNECTION_NAME. On the user's own computer the name is always "contentskills", whatever is set.
 */
function ownConnectionName(): string | null {
  const name = (process.env.MCP_CONNECTION_NAME ?? '').trim();
  if (!name || env.localToken) return null;
  // It is printed inside a command people paste into a terminal, so it is held to what an agent takes as a name.
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(name)) {
    throw new Error(
      `MCP_CONNECTION_NAME is ${JSON.stringify(name.slice(0, 60))}, which cannot name a connection. Use letters, digits, "-" and "_" only, starting with a letter or a digit, 40 at most (for example "videos-example"). See env.example.`,
    );
  }
  return name;
}

export default function SettingsPage() {
  return (
    <Settings
      mcpUrl={`${(process.env.MCP_URL ?? 'http://localhost:4100').replace(/\/+$/, '')}/mcp`}
      connectionName={ownConnectionName()}
    />
  );
}
