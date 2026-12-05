import { isPrivateAddress } from '@contentskills/shared';
import { lookup as dnsLookup } from 'node:dns/promises';
import { createServer, request as httpRequest, type Server } from 'node:http';
import { connect, isIP, type AddressInfo } from 'node:net';

/**
 * A forward proxy the renderer's browser is pointed at, so that a page it
 * draws (a captured web page, or a piece a user's agent wrote) can reach the
 * public internet and nothing else: not this machine's network, not a cloud
 * metadata service, not another service's port.
 *
 * It resolves the host itself and connects to the address it checked, so a name
 * that answers differently the second time cannot slip past. The browser is
 * told (chrome-wrapper.sh) to send it everything but this machine's own
 * addresses: the pipeline's local page server is reached direct, and a
 * link-local address, which a browser would otherwise also send direct, comes
 * here and is refused.
 */
export interface EgressProxy {
  url: string;
  close(): Promise<void>;
}

type Resolve = (host: string) => Promise<string[]>;

const defaultResolve: Resolve = async (host) => (isIP(host) ? [host] : (await dnsLookup(host, { all: true })).map((entry) => entry.address));

/** The one address to connect to, or null when the host is not a public one. */
async function publicAddress(host: string, port: number, resolve: Resolve, allow: (address: string) => boolean): Promise<string | null> {
  if (port !== 80 && port !== 443) return null;
  try {
    const addresses = await resolve(host.replace(/^\[|\]$/g, ''));
    return addresses.length > 0 && addresses.every(allow) ? addresses[0]! : null;
  } catch {
    return null;
  }
}

export async function startEgressProxy(options: { resolve?: Resolve; isPublic?: (address: string) => boolean; allowPorts?: number[] } = {}): Promise<EgressProxy> {
  const resolve = options.resolve ?? defaultResolve;
  const allow = options.isPublic ?? ((address: string) => !isPrivateAddress(address));
  const check = (host: string, port: number) => publicAddress(host, options.allowPorts?.includes(port) ? 443 : port, resolve, allow);

  const server: Server = createServer((clientRequest, clientResponse) => {
    // Plain http through a proxy arrives as a request for an absolute address.
    let target: URL;
    try {
      target = new URL(clientRequest.url ?? '');
    } catch {
      return void clientResponse.writeHead(400).end();
    }
    if (target.protocol !== 'http:') return void clientResponse.writeHead(400).end();
    const port = Number(target.port || 80);
    void check(target.hostname, port).then((address) => {
      if (!address) return void clientResponse.writeHead(403, { 'content-type': 'text/plain' }).end('Blocked: not a public address.');
      const headers = { ...clientRequest.headers };
      delete headers['proxy-connection'];
      const upstream = httpRequest({ host: address, port, method: clientRequest.method, path: `${target.pathname}${target.search}`, headers: { ...headers, host: target.host } }, (response) => {
        clientResponse.writeHead(response.statusCode ?? 502, response.headers);
        response.pipe(clientResponse);
      });
      upstream.on('error', () => clientResponse.headersSent || clientResponse.writeHead(502).end());
      clientRequest.pipe(upstream);
    });
  });

  // https: the browser asks for a tunnel to host:port.
  server.on('connect', (request, socket) => {
    const [host = '', portText = '443'] = (request.url ?? '').split(/:(?=\d+$)/);
    socket.on('error', () => undefined);
    void check(host, Number(portText)).then((address) => {
      if (!address) return void socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      const upstream = connect(Number(portText), address, () => {
        socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        upstream.pipe(socket);
        socket.pipe(upstream);
      });
      upstream.on('error', () => socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'));
      socket.on('close', () => upstream.destroy());
    });
  });

  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}
