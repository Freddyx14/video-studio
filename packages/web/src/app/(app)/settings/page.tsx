import type { Metadata } from 'next';
import { connection } from 'next/server';
import { env } from '@/lib/env';
import { Settings } from './settings';

export const metadata: Metadata = { title: 'Conexión y ajustes' };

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
      `MCP_CONNECTION_NAME es ${JSON.stringify(name.slice(0, 60))}, que no sirve como nombre de conexión. Usa solo letras, dígitos, "-" y "_", empezando por una letra o un dígito, con 40 como máximo (por ejemplo "videos-example"). Mira env.example.`,
    );
  }
  return name;
}

/**
 * The address agents connect to (MCP_URL, then /mcp), or why this site has none.
 *
 * It is read when the page is opened, not when the app is built: a host may keep MCP_URL where a build cannot read it.
 * Vercel stores a production variable as a Secret by default, and a build made in CI with `vercel pull` and
 * `vercel build` is given the placeholder "[SENSITIVE]" instead of its value; the running site is given the value.
 */
function mcpAddress(): { url: string } | { problem: string } {
  const base = (process.env.MCP_URL ?? 'http://localhost:4100').trim().replace(/\/+$/, '');
  let parsed: URL | null = null;
  try {
    parsed = new URL(base);
  } catch {
    // not an address at all, such as a placeholder
  }
  if (!parsed || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
    return {
      problem: `MCP_URL es ${JSON.stringify(base.slice(0, 60))}, que no es una dirección http(s). Ponle la dirección del servidor MCP de este sitio, por ejemplo https://mcp.example.com (mira env.example).`,
    };
  }
  return { url: `${base}/mcp` };
}

export default async function SettingsPage() {
  await connection();
  const mcp = mcpAddress();
  return (
    <Settings
      mcpUrl={'url' in mcp ? mcp.url : null}
      mcpProblem={'problem' in mcp ? mcp.problem : null}
      connectionName={ownConnectionName()}
    />
  );
}
