import { createServer, request, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startEgressProxy, type EgressProxy } from '../src/egress-proxy';

let target: Server;
let targetPort: number;
let proxy: EgressProxy;

/** A request made the way a browser makes one through an http proxy. */
function viaProxy(url: string): Promise<{ status: number; body: string }> {
  const { hostname, port } = new URL(proxy.url);
  return new Promise((resolve, reject) => {
    const outgoing = request({ host: hostname, port, method: 'GET', path: url, headers: { host: new URL(url).host } }, (response) => {
      let body = '';
      response.on('data', (chunk) => (body += chunk));
      response.on('end', () => resolve({ status: response.statusCode ?? 0, body }));
    });
    outgoing.on('error', reject);
    outgoing.end();
  });
}

/** The first line a browser gets back when it asks the proxy for an https tunnel. */
function tunnel(hostPort: string): Promise<string> {
  const { hostname, port } = new URL(proxy.url);
  return new Promise((resolve, reject) => {
    const socket = connect(Number(port), hostname, () => socket.write(`CONNECT ${hostPort} HTTP/1.1\r\nHost: ${hostPort}\r\n\r\n`));
    socket.once('data', (data) => {
      resolve(data.toString().split('\r\n')[0]!);
      socket.destroy();
    });
    socket.on('error', reject);
  });
}

beforeAll(async () => {
  target = createServer((_request, response) => response.end('an internal service'));
  await new Promise<void>((done) => target.listen(0, '127.0.0.1', done));
  targetPort = (target.address() as AddressInfo).port;
  // In the test, "public.test" is a public site that happens to be served by the local target.
  proxy = await startEgressProxy({
    resolve: async (host) => (host === 'public.test' ? ['127.0.0.1'] : host === 'rebind.test' ? ['93.184.216.34', '10.0.0.5'] : host === 'internal.test' ? ['10.0.0.5'] : [host]),
    isPublic: (address) => address === '127.0.0.1' || address === '93.184.216.34',
    allowPorts: [targetPort],
  });
});

afterAll(async () => {
  await proxy.close();
  await new Promise((done) => target.close(done));
});

describe('the renderer’s way out to the network', () => {
  it('lets a page reach a public site', async () => {
    expect(await viaProxy(`http://public.test:${targetPort}/page`)).toEqual({ status: 200, body: 'an internal service' });
    expect(await tunnel(`public.test:${targetPort}`)).toBe('HTTP/1.1 200 Connection Established');
  });

  it('refuses private addresses, by name or by number, over http and https', async () => {
    for (const host of ['internal.test', '10.0.0.5', '169.254.169.254', '192.168.1.1']) {
      expect((await viaProxy(`http://${host}/`)).status, host).toBe(403);
      expect(await tunnel(`${host}:443`), host).toBe('HTTP/1.1 403 Forbidden');
    }
  });

  it('refuses a name that resolves to both a public and a private address', async () => {
    expect((await viaProxy('http://rebind.test/')).status).toBe(403);
  });

  it('refuses other ports, such as a database or a cache', async () => {
    expect((await viaProxy('http://public.test:6379/')).status).toBe(403);
    expect(await tunnel('public.test:5432')).toBe('HTTP/1.1 403 Forbidden');
  });
});
