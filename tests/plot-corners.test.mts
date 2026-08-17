/**
 * Checks for isPlotMapped, the rule that says a farm boundary is actually surveyed. Run with
 * `npm test`.
 *
 * node:test + node:assert, matching the other suites. Imports are relative because Node does not
 * read tsconfig `paths`.
 *
 * Worth testing because a count alone is the obvious wrong answer: four pins dropped on the same
 * spot, or along a straight line, satisfy "four corners" and enclose nothing — and a plot with no
 * area is what silently reaches the backend as a farm of 0 hectares.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  MIN_PLOT_CORNERS,
  isPlotMapped,
  calculatePolygonArea,
  distanceMeters,
} from "../src/lib/utils/geo-calculator.ts";

/** A square roughly 1 km on a side near Zaria, Kaduna — four genuine corners. */
const SQUARE = [
  { lat: 11.0, lng: 7.7 },
  { lat: 11.0, lng: 7.71 },
  { lat: 11.01, lng: 7.71 },
  { lat: 11.01, lng: 7.7 },
];

describe("isPlotMapped — four corners on real ground", () => {
  test("a four-corner plot passes", () => {
    assert.equal(MIN_PLOT_CORNERS, 4);
    assert.equal(isPlotMapped(SQUARE), true);
  });

  test("more corners are fine — plots are not all rectangles", () => {
    assert.equal(isPlotMapped([...SQUARE, { lat: 11.005, lng: 7.695 }]), true);
  });

  test("fewer than four is rejected, triangle included", () => {
    assert.equal(isPlotMapped(SQUARE.slice(0, 3)), false);
    assert.equal(isPlotMapped(SQUARE.slice(0, 1)), false);
    assert.equal(isPlotMapped([]), false);
  });

  test("four pins on the same spot enclose nothing", () => {
    const stacked = [SQUARE[0], SQUARE[0], SQUARE[0], SQUARE[0]];
    assert.equal(calculatePolygonArea(stacked), 0);
    assert.equal(isPlotMapped(stacked), false);
  });

  test("four pins in a straight line enclose nothing", () => {
    const line = [
      { lat: 11.0, lng: 7.7 },
      { lat: 11.0, lng: 7.71 },
      { lat: 11.0, lng: 7.72 },
      { lat: 11.0, lng: 7.73 },
    ];
    assert.equal(isPlotMapped(line), false);
  });

  test("a missing or non-array boundary is not a plot", () => {
    assert.equal(isPlotMapped(undefined as never), false);
    assert.equal(isPlotMapped(null as never), false);
  });
});

describe("distanceMeters — how far the surveyor has walked from the last corner", () => {
  test("standing on the corner reads zero, not a rounding artefact", () => {
    assert.equal(distanceMeters(SQUARE[0], SQUARE[0]), 0);
  });

  test("one degree of latitude is ~111.19 km anywhere", () => {
    const d = distanceMeters({ lat: 11, lng: 7.7 }, { lat: 12, lng: 7.7 });
    assert.ok(Math.abs(d - 111_319) < 200, `expected ~111.3 km, got ${d}`);
  });

  test("a degree of longitude shrinks with latitude — the reason flat maths is wrong here", () => {
    const atEquator = distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 1 });
    const atZaria = distanceMeters({ lat: 11, lng: 7 }, { lat: 11, lng: 8 });
    assert.ok(Math.abs(atEquator - 111_319) < 200, `expected ~111.3 km, got ${atEquator}`);
    assert.ok(atZaria < atEquator, "a degree of longitude must be shorter at 11°N than at 0°");
    assert.ok(Math.abs(atZaria - atEquator * Math.cos((11 * Math.PI) / 180)) < 200);
  });

  test("plot-scale legs land in metres, and the measure is symmetric", () => {
    const leg = distanceMeters(SQUARE[0], SQUARE[1]);
    assert.ok(leg > 1000 && leg < 1200, `expected roughly 1 km, got ${leg}`);
    assert.equal(distanceMeters(SQUARE[1], SQUARE[0]), leg);
  });
});
