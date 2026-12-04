import type { Metadata } from 'next';
import { Settings } from './settings';

export const metadata: Metadata = { title: 'Connect and settings' };

export default function SettingsPage() {
  return <Settings mcpUrl={`${(process.env.MCP_URL ?? 'http://localhost:4100').replace(/\/+$/, '')}/mcp`} />;
}
