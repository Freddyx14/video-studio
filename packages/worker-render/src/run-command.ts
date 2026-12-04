import { spawn } from 'node:child_process';
import { join } from 'node:path';
import type { PipelineCommand } from './commands';

export type RunCommand = (
  command: PipelineCommand,
  options: { pipelineDir: string; onOutput: (chunk: string) => void; env?: Record<string, string>; timeoutMs?: number },
) => Promise<number>;

/** The only variables a pipeline process may see. Never the worker's database or storage secrets. */
const PASSED = ['PATH', 'HOME', 'LANG', 'LC_ALL', 'TMPDIR', 'TZ', 'CHROME_PATH', 'CHROME_BIN', 'CHROME_SANDBOX', 'DISPLAY', 'XAUTHORITY', 'UV_CACHE_DIR', 'XDG_CACHE_HOME'];

export function pipelineEnv(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [name, value] of Object.entries(source)) {
    if (value !== undefined && (PASSED.includes(name) || name.startsWith('CONTENTSKILLS_'))) env[name] = value;
  }
  return env;
}

/** Runs one pipeline script as a child process and reports its exit code. */
export const runPipelineCommand: RunCommand = (command, { pipelineDir, onOutput, env, timeoutMs }) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(pipelineDir, 'pipeline', command.script), ...command.args], {
      cwd: pipelineDir,
      env: { ...pipelineEnv(), ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      // Its own process group, so a stuck render can be stopped together with the browsers and encoders it started.
      detached: true,
    });
    // A piece or shader a user wrote may never finish; no job may hold a worker for ever.
    const timer = timeoutMs
      ? setTimeout(() => {
          onOutput(`\nStopped: the job ran for more than ${Math.round(timeoutMs / 60000)} minutes.\n`);
          try {
            if (child.pid) process.kill(-child.pid, 'SIGKILL');
          } catch {
            child.kill('SIGKILL');
          }
        }, timeoutMs)
      : null;
    child.on('close', () => timer && clearTimeout(timer));
    child.stdout.on('data', (chunk: Buffer) => onOutput(chunk.toString('utf8')));
    child.stderr.on('data', (chunk: Buffer) => onOutput(chunk.toString('utf8')));
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });
