import { describe, expect, it } from 'vitest';
import { isPrivateAddress, isPublicUrl } from '@contentskills/shared';

describe('addresses a worker may open', () => {
  it('knows private, loopback, link-local and mapped addresses from public ones', () => {
    for (const address of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '::ffff:127.0.0.1', 'not-an-ip']) {
      expect(isPrivateAddress(address), address).toBe(true);
    }
    for (const address of ['8.8.8.8', '172.32.0.1', '1.1.1.1', '2606:4700:4700::1111']) {
      expect(isPrivateAddress(address), address).toBe(false);
    }
  });

  it('refuses anything that is not a plain public web address, without touching the network', async () => {
    for (const url of [
      'http://127.0.0.1/', 'http://localhost/', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]/', 'http://10.0.0.5:80/',
      'file:///etc/passwd', 'ftp://example.com/', 'http://example.com:6379/', 'http://user:pw@example.com/', 'http://intranet/', 'http://db.internal/', 'http://printer.local/', 'nonsense',
    ]) {
      expect(await isPublicUrl(url), url).toBe(false);
    }
    expect(await isPublicUrl('https://8.8.8.8/')).toBe(true);
  });
});
