/**
 * Checks for the two pure functions that guard a security boundary. Run with `npm test`.
 *
 * node:test + node:assert, no framework, no config — Node strips the types itself. Imports are
 * relative because Node does not read tsconfig `paths`.
 *
 * Deliberately narrow: this covers the request-path guard and the role decoder, the two places
 * where getting the logic wrong is exploitable rather than merely wrong. Cookie chunking is not
 * here — it imports "server-only", which only resolves inside Next's bundler.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { isSafeSegment } from "../src/lib/proxy-path.ts";
import { rolesFromAccessToken, rolesAllow, ADMIN_ROLES } from "../src/lib/auth/roles.ts";

/** Build a JWT-shaped string with the given payload. Signature is irrelevant — we only decode. */
function tokenWith(payload: unknown): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `header.${body}.signature`;
}

describe("isSafeSegment — proxy path traversal guard", () => {
  test("accepts ordinary path segments", () => {
    for (const segment of ["auth", "me", "admin-dashboard", "files", "abc123", "a.png", "a%20b"]) {
      assert.equal(isSafeSegment(segment), true, `expected ${segment} to be allowed`);
    }
  });

  test("rejects dot segments in plain and encoded form", () => {
    for (const segment of ["..", ".", "%2e%2e", "%2E%2E", "%2e", "%2e%2E"]) {
      assert.equal(isSafeSegment(segment), false, `expected ${segment} to be rejected`);
    }
  });

  test("rejects embedded separators, which would smuggle extra path components", () => {
    for (const segment of ["a/b", "a%2Fb", "a\\b", "a%5Cb", "%2f", "..%2f.."]) {
      assert.equal(isSafeSegment(segment), false, `expected ${segment} to be rejected`);
    }
  });

  test("rejects malformed percent-encoding rather than passing it through", () => {
    // decodeURIComponent throws on these; a `catch` that returned true would hand the raw bytes
    // to the upstream URL.
    for (const segment of ["%", "%zz", "%e0%a4%a"]) {
      assert.equal(isSafeSegment(segment), false, `expected ${segment} to be rejected`);
    }
  });

  test("a full traversal attempt is rejected as a whole path", () => {
    const path = ["a", "..", "..", "etc"];
    assert.equal(path.every(isSafeSegment), false);
  });
});

describe("rolesFromAccessToken — claim decoding", () => {
  test("reads a plain string array from `roles`", () => {
    const roles = rolesFromAccessToken(tokenWith({ roles: ["ADMIN", "FARMER"] }));
    assert.deepEqual(roles, new Set(["ADMIN", "FARMER"]));
  });

  test("strips Spring's ROLE_ prefix and normalises case", () => {
    const roles = rolesFromAccessToken(tokenWith({ roles: ["ROLE_admin", "role_farmer"] }));
    // `role_farmer` keeps its prefix: the regex is anchored and case-sensitive by design, so this
    // pins the actual behaviour rather than the hoped-for one.
    assert.equal(roles?.has("ADMIN"), true);
    assert.equal(roles?.has("ROLE_FARMER"), true);
  });

  test("reads object arrays under `authorities` (name or authority key)", () => {
    assert.deepEqual(
      rolesFromAccessToken(tokenWith({ authorities: [{ name: "owner" }] })),
      new Set(["OWNER"]),
    );
    assert.deepEqual(
      rolesFromAccessToken(tokenWith({ authorities: [{ authority: "ROLE_SUPER_ADMIN" }] })),
      new Set(["SUPER_ADMIN"]),
    );
  });

  test("reads Keycloak's realm_access.roles", () => {
    const roles = rolesFromAccessToken(tokenWith({ realm_access: { roles: ["admin"] } }));
    assert.deepEqual(roles, new Set(["ADMIN"]));
  });

  test("splits a space- or comma-delimited `scope` string", () => {
    assert.deepEqual(rolesFromAccessToken(tokenWith({ scope: "admin farmer" })), new Set(["ADMIN", "FARMER"]));
    assert.deepEqual(rolesFromAccessToken(tokenWith({ scope: "admin,farmer" })), new Set(["ADMIN", "FARMER"]));
  });

  test("decodes base64url payloads containing - and _", () => {
    // A payload whose base64 encoding uses the URL-safe alphabet; plain atob would choke on it.
    const roles = rolesFromAccessToken(tokenWith({ roles: ["ADMIN"], note: "a>b?c~d" }));
    assert.equal(roles?.has("ADMIN"), true);
  });

  test("returns null — not an empty set — when no claim is recognised", () => {
    // This distinction is the whole fail-open contract: null means "unknown", and callers allow.
    // An empty Set would mean "definitely no roles" and would lock every user out.
    assert.equal(rolesFromAccessToken(tokenWith({ sub: "user-1" })), null);
    assert.equal(rolesFromAccessToken(tokenWith({ roles: [] })), null);
  });

  test("returns null when the claim exists but yields no usable names", () => {
    // Separate from the case above because it reaches a different branch: the list is non-empty, so
    // the early return doesn't fire and the final `size > 0 ? roles : null` is what decides. Both
    // paths must agree on null, because null is what rolesAllow turns into a denial.
    assert.equal(rolesFromAccessToken(tokenWith({ roles: [123, {}, null] })), null);
    assert.equal(rolesFromAccessToken(tokenWith({ authorities: [{ id: "no-name-key" }] })), null);
    assert.equal(rolesFromAccessToken(tokenWith({ roles: [""] })), null);
  });

  test("reads the shape this backend actually issues", () => {
    // JwtTokenProviderImpl.kt: .claim("roles", roles.map { it.name }) — pinned against a live token
    // from the running backend, which returns ["SUPER_ADMIN"] for the platform admin.
    assert.deepEqual(rolesFromAccessToken(tokenWith({
      sub: "76508ca4", iss: "agri", tenantId: "t1", email: "admin@platform.com",
      roles: ["SUPER_ADMIN"], sessionId: "s1",
    })), new Set(["SUPER_ADMIN"]));
  });

  test("returns null for anything that is not a decodable JWT", () => {
    for (const value of [undefined, null, 42, "", "not-a-jwt", "a.b", "a.!!!.c", tokenWith("a string")]) {
      assert.equal(rolesFromAccessToken(value), null, `expected null for ${String(value)}`);
    }
  });
});

describe("rolesAllow — the gate itself", () => {
  test("denies when roles could not be determined (fail closed)", () => {
    // The claim name is pinned against the live backend, so an unreadable token is a genuine
    // anomaly rather than a shape we failed to anticipate — deny it.
    assert.equal(rolesAllow(null, ADMIN_ROLES), false);
    assert.equal(rolesAllow(rolesFromAccessToken("not-a-jwt"), ADMIN_ROLES), false);
  });

  test("allows when the user holds any one of the required roles", () => {
    assert.equal(rolesAllow(new Set(["FARMER", "ADMIN"]), ADMIN_ROLES), true);
    assert.equal(rolesAllow(new Set(["OWNER"]), ADMIN_ROLES), true);
  });

  test("denies when the user holds none of them", () => {
    assert.equal(rolesAllow(new Set(["FARMER"]), ADMIN_ROLES), false);
    assert.equal(rolesAllow(new Set(["EXTENSION_WORKER"]), ["SUPER_ADMIN", "OWNER"]), false);
    assert.equal(rolesAllow(new Set([]), ADMIN_ROLES), false);
  });

  test("end to end: an extension worker's token does not open an admin route", () => {
    const roles = rolesFromAccessToken(tokenWith({ authorities: [{ authority: "ROLE_EXTENSION_WORKER" }] }));
    assert.equal(rolesAllow(roles, ADMIN_ROLES), false);
  });
});
