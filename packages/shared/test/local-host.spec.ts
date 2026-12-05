import { describe, expect, it } from 'vitest';
import { isLocalHost, isLocalOrigin } from '../src/local-host';

describe('who a local install answers', () => {
  it('takes a Host that names this computer, with or without a port', () => {
    for (const host of ['localhost', 'localhost:4100', 'LOCALHOST:3000', '127.0.0.1', '127.0.0.1:4000', '[::1]', '[::1]:4200']) {
      expect(isLocalHost(host), host).toBe(true);
    }
  });

  it('refuses any other name, however much it looks like this computer', () => {
    for (const host of [
      undefined,
      null,
      '',
      'evil.example',
      'evil.example:4100',
      'localhost.evil.example',
      '127.0.0.1.evil.example:4100',
      'evil.example:4100@localhost',
      'localhost:4100.evil.example',
      'localhost:',
      'localhost:4100/x',
      ' localhost',
      '127.0.0.2',
      '192.168.1.20:4100',
      '0.0.0.0:4100',
    ]) {
      expect(isLocalHost(host), String(host)).toBe(false);
    }
  });

  it('takes a request with no Origin (an agent, a command) and a page served from this computer', () => {
    for (const origin of [undefined, null, '', 'http://localhost:3000', 'http://127.0.0.1:6274', 'https://localhost', 'http://[::1]:3000']) {
      expect(isLocalOrigin(origin), String(origin)).toBe(true);
    }
  });

  it('refuses a page from anywhere else, and a sandboxed frame', () => {
    for (const origin of ['null', 'https://evil.example', 'http://evil.example:4100', 'http://localhost.evil.example', 'file://', 'chrome-extension://abcdef', 'not a url']) {
      expect(isLocalOrigin(origin), origin).toBe(false);
    }
  });
});
