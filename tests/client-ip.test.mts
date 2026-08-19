/**
 * Checks trustedClientIp, the single source of the address the backend records and rate-limits on.
 * Run with `npm test`.
 *
 * node:test + node:assert, matching the other suites. Imports are relative because Node does not
 * read tsconfig `paths`.
 *
 * Worth testing because both failure modes are silent. Taking the leftmost entry of a forwarded
 * chain looks correct — it is the advice everyone gives — and returns whatever the caller sent,
 * which lands in an audit trail as though it were established fact and lets a rate limit keyed on
 * it be evaded by sending a different value each request. And inventing a stand-in when nothing is
 * known writes a specific, plausible, untrue address into a sign-in record.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { trustedClientIp } from "../src/lib/client-ip.ts";

const headers = (init: Record<string, string>) => new Headers(init);

describe("trustedClientIp", () => {
  test("takes the entry the platform appended, not the one the caller sent", () => {
    // A caller who sends their own x-forwarded-for has it preserved on the left; Vercel appends
    // the address it actually saw. Reading the left would return the caller's invention.
    const resolved = trustedClientIp(headers({ "x-forwarded-for": "1.2.3.4, 41.58.120.9" }));

    assert.equal(resolved, "41.58.120.9");
  });

  test("handles a single-entry chain", () => {
    assert.equal(trustedClientIp(headers({ "x-forwarded-for": "41.58.120.9" })), "41.58.120.9");
  });

  test("tolerates the spacing the header is written with", () => {
    assert.equal(
      trustedClientIp(headers({ "x-forwarded-for": " 1.2.3.4 ,  41.58.120.9 " })),
      "41.58.120.9",
    );
  });

  test("ignores empty entries rather than returning one", () => {
    assert.equal(trustedClientIp(headers({ "x-forwarded-for": "41.58.120.9, ,," })), "41.58.120.9");
  });

  test("falls back to x-real-ip when there is no chain", () => {
    assert.equal(trustedClientIp(headers({ "x-real-ip": "41.58.120.9" })), "41.58.120.9");
  });

  test("prefers the chain over x-real-ip", () => {
    const resolved = trustedClientIp(
      headers({ "x-forwarded-for": "1.2.3.4, 41.58.120.9", "x-real-ip": "8.8.8.8" }),
    );

    assert.equal(resolved, "41.58.120.9");
  });

  /**
   * The property that matters most. Returning a placeholder here is how "127.0.0.1" ended up
   * recorded as the origin of real sign-ins — callers must be able to tell "unknown" from an
   * address, so they can omit the header and let the backend say so.
   */
  test("returns null when nothing identifies the caller, rather than inventing an address", () => {
    assert.equal(trustedClientIp(headers({})), null);
    assert.equal(trustedClientIp(headers({ "x-forwarded-for": "" })), null);
    assert.equal(trustedClientIp(headers({ "x-forwarded-for": "  ,  " })), null);
  });

  test("two callers behind one proxy resolve differently", () => {
    // The regression guard for the rate limiter: keyed on a constant, one caller's failed logins
    // lock out everybody.
    const first = trustedClientIp(headers({ "x-forwarded-for": "41.58.120.9" }));
    const second = trustedClientIp(headers({ "x-forwarded-for": "197.210.60.4" }));

    assert.notEqual(first, second);
  });
});
