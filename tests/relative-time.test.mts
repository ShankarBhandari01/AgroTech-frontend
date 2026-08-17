/**
 * Checks for relativeTime, the notification bell's timestamp formatter. Run with `npm test`.
 *
 * node:test + node:assert, matching security.test.mts. Imports are relative because Node does not
 * read tsconfig `paths`.
 *
 * Worth testing because it is five branches over arithmetic, and every one of them is a boundary:
 * the failures here are off-by-one at 60 seconds, at 60 minutes, at 24 hours, at 7 days — and a
 * negative reading when the server clock runs ahead of the browser's.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { relativeTime } from "../src/lib/utils/relative-time.ts";

/** A fixed "now" so these assertions do not depend on when the suite runs. */
const NOW = Date.parse("2026-08-16T12:00:00.000Z");

/** An ISO string `seconds` before NOW. */
function ago(seconds: number): string {
  return new Date(NOW - seconds * 1000).toISOString();
}

describe("relativeTime — the bell's timestamps", () => {
  test("anything under a minute reads as Just now", () => {
    assert.equal(relativeTime(ago(0), NOW), "Just now");
    assert.equal(relativeTime(ago(1), NOW), "Just now");
    assert.equal(relativeTime(ago(59), NOW), "Just now");
  });

  test("the minute boundary flips at exactly 60 seconds", () => {
    assert.equal(relativeTime(ago(60), NOW), "1m ago");
    assert.equal(relativeTime(ago(119), NOW), "1m ago");
    assert.equal(relativeTime(ago(120), NOW), "2m ago");
  });

  test("the hour boundary flips at exactly 60 minutes", () => {
    assert.equal(relativeTime(ago(59 * 60), NOW), "59m ago");
    assert.equal(relativeTime(ago(60 * 60), NOW), "1h ago");
    assert.equal(relativeTime(ago(23 * 3600), NOW), "23h ago");
  });

  test("the day boundary flips at exactly 24 hours", () => {
    assert.equal(relativeTime(ago(24 * 3600), NOW), "1d ago");
    assert.equal(relativeTime(ago(6 * 24 * 3600), NOW), "6d ago");
  });

  test("past a week it becomes a date, because elapsed time stops being the useful fact", () => {
    const sevenDays = relativeTime(ago(7 * 24 * 3600), NOW);
    assert.ok(!sevenDays.endsWith("d ago"), `expected a date, got ${sevenDays}`);
    assert.ok(sevenDays.length > 0);
  });

  test("a future timestamp reads as Just now, never negative", () => {
    // The server's clock running a second ahead of the browser is ordinary skew. "-1m ago" is not
    // something a user should ever be shown for it.
    assert.equal(relativeTime(new Date(NOW + 5000).toISOString(), NOW), "Just now");
    assert.equal(relativeTime(new Date(NOW + 86_400_000).toISOString(), NOW), "Just now");
  });

  test("an unparseable timestamp yields an empty string rather than 'Invalid Date'", () => {
    assert.equal(relativeTime("not a date", NOW), "");
    assert.equal(relativeTime("", NOW), "");
  });
});
