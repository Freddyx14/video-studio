// Keeps a headless Chrome page off this computer's and the local network's addresses.
// A storyboard, a piece's props or a captured web page may name any address, and the page loads it: without this,
// a storyboard someone else wrote could make a render call a service on this computer or the local network (a router,
// a dev server, a cloud metadata address), and a capture could photograph one into the project's files.
// The render's own page server is the one local address a page may reach; everything else must be on the internet.
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';

const v4 = ip => ip.split('.').map(Number);
const inV4 = (ip, base, bits) => {
  const a = v4(ip), b = v4(base);
  const n = x => ((x[0] << 24) >>> 0) + (x[1] << 16) + (x[2] << 8) + x[3];
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return ((n(a) & mask) >>> 0) === ((n(b) & mask) >>> 0);
};
const PRIVATE_V4 = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]];

/** True for an address that is not on the public internet: this computer, the local network, link-local, metadata, multicast. */
export function isPrivateAddress(ip) {
  if (isIP(ip) === 4) return PRIVATE_V4.some(([base, bits]) => inV4(ip, base, bits));
  if (isIP(ip) !== 6) return true;
  const low = ip.toLowerCase();
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(low);
  if (mapped) return isPrivateAddress(mapped[1]);
  return low === '::' || low === '::1' || /^f[cd]/.test(low) || /^fe[89ab]/.test(low) || /^ff/.test(low) || low.startsWith('64:ff9b:') || low.startsWith('2001:db8:');
}

/**
 * Whether a page may load `address`. `allow` lists origins it may reach although they are local (the render's own
 * page server). Names are looked up, and refused if any address they give is private.
 * @returns {Promise<string|null>} null when allowed, or why not, in words.
 */
export async function refusal(address, allow = [], resolve = lookup) {
  let url;
  try { url = new URL(address); } catch { return 'not a web address'; }
  if (url.protocol === 'data:' || url.protocol === 'blob:' || url.protocol === 'about:') return null;
  if (allow.includes(url.origin)) return null;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return `${url.protocol} addresses are not loaded`;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) return 'it is on this computer';
  const addresses = isIP(host) ? [host] : await resolve(host, {all: true}).then(found => found.map(entry => entry.address), () => []);
  if (!addresses.length) return null;      // Chrome cannot reach it either
  return addresses.some(isPrivateAddress) ? 'it is on this computer or the local network' : null;
}

/**
 * Turns the guard on for one page of a Chrome driven over the DevTools protocol. `page(method, params)` sends a
 * command to the page's session; `onEvent(listener)` registers a listener for the session's events.
 * Each request the page makes (redirects included) waits until its address has been checked.
 */
export async function guardPage(page, onEvent, {allow = [], log = message => console.warn(message)} = {}) {
  const told = new Set();
  onEvent(async message => {
    if (message.method !== 'Fetch.requestPaused') return;
    const {requestId, request} = message.params;
    const why = await refusal(request.url, allow).catch(() => 'its address could not be checked');
    if (why) {
      const origin = (() => { try { return new URL(request.url).origin; } catch { return request.url.slice(0, 80); } })();
      if (!told.has(origin)) { told.add(origin); log(`Did not load ${origin}: ${why}.`); }
      return page('Fetch.failRequest', {requestId, errorReason: 'AccessDenied'}).catch(() => {});
    }
    return page('Fetch.continueRequest', {requestId}).catch(() => {});
  });
  await page('Fetch.enable', {patterns: [{urlPattern: '*', requestStage: 'Request'}]});
}
