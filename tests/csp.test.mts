/**
 * Checks the Content-Security-Policy the app actually serves.
 * Run with `npm test`.
 *
 * node:test + node:assert, matching the other suites. The config is required directly — it is a
 * CommonJS module, which is why eslint's no-require-imports is turned off for *.config.js.
 *
 * Worth testing because a CSP failure is silent from the server's side. The address lookup shipped
 * blocked for weeks: the code was correct, the request was simply never allowed to leave the
 * browser, and nothing on the server ever saw it. A third-party tag fails the same way — it looks
 * installed and records nothing — so the policy that permits it is worth asserting rather than
 * eyeballing.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const nextConfig = require('../next.config.js');

async function directives(): Promise<Record<string, string>> {
  const headers = await nextConfig.headers();
  const csp = headers
    .flatMap((h: any) => h.headers)
    .find((h: any) => h.key.toLowerCase() === 'content-security-policy');
  assert.ok(csp, 'a Content-Security-Policy header must be served');

  return Object.fromEntries(
    csp.value.split(';').map((part: string) => {
      const [name, ...rest] = part.trim().split(/\s+/);
      return [name, rest.join(' ')];
    }),
  );
}

describe('Content-Security-Policy', () => {
  test('permits the Clarity tag to load and to upload', async () => {
    const d = await directives();
    // Two separate permissions, and missing either one breaks it silently: the tag is fetched from
    // www.clarity.ms, then uploads to per-region subdomains.
    assert.match(d['script-src'], /clarity\.ms/);
    assert.match(d['connect-src'], /clarity\.ms/);
  });

  test('still confines everything else to the app itself', async () => {
    const d = await directives();
    assert.match(d['default-src'], /'self'/);
    assert.equal(d['object-src'], "'none'");
    assert.equal(d['frame-ancestors'], "'none'");
    assert.equal(d['base-uri'], "'self'");
    assert.equal(d['form-action'], "'self'");
  });

  test('connect-src keeps its own origin alongside any third party', async () => {
    // The Clarity host is appended to this list, never substituted for it. Replacing it would cut
    // the app off from its own API — the failure would be total rather than subtle.
    const d = await directives();
    assert.match(d['connect-src'], /'self'/);
  });

  test('upgrade-insecure-requests survives', async () => {
    const d = await directives();
    assert.ok('upgrade-insecure-requests' in d);
  });
});
