// Builds chrome.json, the seccomp profile the render worker runs under, from
// Docker's default profile (docker-default.json, from the moby project,
// Apache-2.0) plus the few system calls Chrome's own sandbox needs to make its
// user and PID namespaces. Everything else stays exactly as Docker's default.
//
//   node packages/worker-render/seccomp/build.mjs
//   docker run --security-opt seccomp=packages/worker-render/seccomp/chrome.json -e CHROME_SANDBOX=1 …
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const profile = JSON.parse(readFileSync(join(here, 'docker-default.json'), 'utf8'));

// Docker allows these only with CAP_SYS_ADMIN (or, for clone, only without
// namespace flags). Chrome's sandbox calls them unprivileged, to lock its own
// renderers into empty namespaces. clone3 is left answering "not implemented",
// as in Docker's default, so the C library falls back to clone.
const FOR_CHROME_SANDBOX = ['clone', 'unshare', 'setns', 'chroot'];

profile.syscalls.push({
  names: FOR_CHROME_SANDBOX,
  action: 'SCMP_ACT_ALLOW',
  comment: "Added for Chrome's sandbox (user and PID namespaces for its renderers).",
});

writeFileSync(join(here, 'chrome.json'), `${JSON.stringify(profile, null, 2)}\n`);
console.log(`Wrote chrome.json: Docker's default profile plus ${FOR_CHROME_SANDBOX.join(', ')}.`);
