// node --test pipeline/net-guard.test.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {connect} from 'node:net';
import {test} from 'node:test';
import {guardBrowser, guardPage, isPrivateAddress, refusal} from './net-guard.mjs';

test('addresses on this computer, the local network, link-local and metadata are private', () => {
  for (const ip of ['127.0.0.1', '127.8.9.10', '0.0.0.0', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '224.0.0.1',
    '::1', '::', 'fd00::1', 'fc12::3', 'fe80::1', '::ffff:127.0.0.1', '::ffff:192.168.0.10', '::ffff:7f00:1', '::ffff:a9fe:a9fe', '0:0:0:0:0:ffff:c0a8:1', '::7f00:1',
    '64:ff9b::7f00:1', '2002:7f00:1::', 'fec0::1', 'fe80::1%en0', 'not-an-ip']) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '192.169.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8', '::ffff:808:808']) {
    assert.equal(isPrivateAddress(ip), false, ip);
  }
});

test('a page may load the internet and the addresses it is allowed, nothing else', async () => {
  const dns = {'example.com': ['93.184.215.14'], 'rebind.example': ['93.184.215.14', '127.0.0.1'], 'router.example': ['192.168.1.1']};
  const resolve = async host => (dns[host] ?? []).map(address => ({address}));
  const own = 'http://127.0.0.1:4567';
  assert.equal(await refusal('https://example.com/a.png', [own], resolve), null);
  assert.equal(await refusal(`${own}/pipeline/draft/`, [own], resolve), null);
  assert.equal(await refusal('data:image/png;base64,AAAA', [own], resolve), null);
  for (const address of ['http://127.0.0.1:4568/', 'http://localhost:3000/', 'http://app.localhost/', 'http://[::1]:8080/', 'http://169.254.169.254/latest/meta-data/',
    'http://192.168.1.1/', 'https://router.example/', 'https://rebind.example/', 'http://0x7f000001/', 'http://2130706433/', 'http://[::ffff:127.0.0.1]:8080/', 'http://[::ffff:169.254.169.254]/', 'file:///etc/passwd', 'ftp://example.com/']) {
    assert.notEqual(await refusal(address, [own], resolve), null, address);
  }
});

test('the guard stops a request to a private address and lets the rest through', async () => {
  const sent = [], listeners = [];
  const page = async (method, params) => { sent.push([method, params]); return {}; };
  await guardPage(page, listener => listeners.push(listener), {allow: ['http://127.0.0.1:4567'], log: () => {}});
  assert.deepEqual(sent.shift(), ['Fetch.enable', {patterns: [{urlPattern: '*', requestStage: 'Request'}]}]);
  const paused = (requestId, url) => Promise.all(listeners.map(listener => listener({method: 'Fetch.requestPaused', params: {requestId, request: {url}}})));
  await paused('a', 'http://127.0.0.1:4567/library/_shared/stage.html');
  await paused('b', 'http://127.0.0.1:9/');
  await paused('c', 'http://10.0.0.5/admin');
  assert.deepEqual(sent, [
    ['Fetch.continueRequest', {requestId: 'a'}],
    ['Fetch.failRequest', {requestId: 'b', errorReason: 'AccessDenied'}],
    ['Fetch.failRequest', {requestId: 'c', errorReason: 'AccessDenied'}],
  ]);
});

test("the browser's proxy opens nothing on this computer, by address or by a name that leads to it", async () => {
  let reached = 0;
  const target = createServer((_, res) => { reached++; res.end('private'); });
  target.on('connection', () => { reached++; });
  await new Promise(ok => target.listen(0, '127.0.0.1', ok));
  const port = target.address().port;
  const given = process.env.CONTENTSKILLS_EGRESS_PROXY; delete process.env.CONTENTSKILLS_EGRESS_PROXY;
  const guard = await guardBrowser({ownPort: 4567, resolve: async () => [{address: '::ffff:7f00:1', family: 6}]});
  if (given !== undefined) process.env.CONTENTSKILLS_EGRESS_PROXY = given;
  const proxyPort = Number(/--proxy-server=http:\/\/127\.0\.0\.1:(\d+)/.exec(guard.flags.join(' '))[1]);
  const ask = request => new Promise((ok, bad) => {
    const socket = connect(proxyPort, '127.0.0.1', () => socket.write(request)); let answer = '';
    socket.on('data', chunk => { answer += chunk; if (answer.includes('\r\n')) { socket.destroy(); ok(answer.split('\r\n')[0]); } }); socket.on('error', bad);
  });
  try {
    for (const host of ['127.0.0.1', 'localhost', '[::1]', '[::ffff:7f00:1]', 'rebind.example']) {
      assert.match(await ask(`CONNECT ${host}:${port} HTTP/1.1\r\nhost: ${host}:${port}\r\n\r\n`), /403/, `tunnel to ${host}`);
      assert.match(await ask(`GET http://${host}:${port}/ HTTP/1.1\r\nhost: ${host}:${port}\r\n\r\n`), /403/, `request to ${host}`);
    }
    assert.equal(reached, 0);
    assert.ok(guard.flags.includes('--proxy-bypass-list=<-loopback>;127.0.0.1:4567'), 'only the render\'s own page server is reached directly');
  } finally { guard.close(); target.close(); target.closeAllConnections(); }
});
