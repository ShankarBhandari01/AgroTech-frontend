/**
 * Checks the accessors the pending-registrations page reads farmers through.
 * Run with `npm test`.
 *
 * node:test + node:assert, matching the other suites. The accessors are duplicated here rather than
 * imported: the page is a `'use client'` React module that pulls in next/navigation and lucide, none
 * of which load under bare `node --test`. What is worth guarding is the *shape contract*, and that
 * is what the fixture below encodes.
 *
 * Worth testing because this page has now been broken twice by the same cause, and both times
 * silently. It read `farmer.user.firstName` — a shape the API stopped returning — so every read
 * resolved to undefined: rows rendered "Unnamed", clicking one selected nothing, and Approve
 * submitted an undefined id. Nothing threw. Optional chaining is what made it quiet, and a type of
 * `any` is what let it compile.
 *
 * The fixture mirrors RankedFarmerResponse.kt field for field. If the backend shape changes, change
 * the fixture — and this suite tells you what the page needs updating to.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

const farmerId = (f: any): string | undefined => f?.userId ?? f?.id;
const farmerName = (f: any): string =>
  [f?.firstName, f?.lastName].filter(Boolean).join(' ').trim() || 'Unnamed';
/** Every plot the review screen renders. Farm attributes moved here in the normalization. */
const farmsOf = (f: any): any[] => (Array.isArray(f?.farms) ? f.farms : []);

/** One row exactly as `/admin-dashboard/farmers/ranked` returns it — flat, with farms nested. */
const RANKED_FARMER = {
  id: 'b1f0c2d4-0000-4000-8000-000000000001',
  userId: 'b1f0c2d4-0000-4000-8000-000000000001',
  firstName: 'Martha',
  lastName: 'Maxwell',
  email: 'ivymartimaxx@example.com',
  phone: '+2348012345678',
  nin: '12345678901',
  gender: 'female',
  vulnerabilityScore: 0,
  verificationStatus: 'PENDING',
  farms: [
    { id: 'f1', farmSize: '2.5', lga: 'Kaduna North', state: 'Kaduna', landTenure: 'owned' },
    { id: 'f2', farmSize: '1.0', lga: 'Chikun', state: 'Kaduna', landTenure: 'rented' },
  ],
};

test('a farmer is identified by the id the list is keyed on', () => {
  assert.equal(farmerId(RANKED_FARMER), 'b1f0c2d4-0000-4000-8000-000000000001');
});

test('the name comes from the top level, not a nested user object', () => {
  // The exact regression: `RANKED_FARMER.user` does not exist, and reading through it gave
  // "Unnamed" for a farmer whose name was sitting right there.
  assert.equal((RANKED_FARMER as any).user, undefined);
  assert.equal(farmerName(RANKED_FARMER), 'Martha Maxwell');
});

test('a farmer with only one name still reads as that name', () => {
  // Self-registration means a missing surname is ordinary data, not a broken row.
  assert.equal(farmerName({ firstName: 'Lala' }), 'Lala');
  assert.equal(farmerName({ lastName: 'Max' }), 'Max');
});

test('"Unnamed" is reserved for a farmer with genuinely no name', () => {
  assert.equal(farmerName({ email: 'x@example.com' }), 'Unnamed');
  assert.equal(farmerName(undefined), 'Unnamed');
});

test('farm attributes come from farms[], where the normalization moved them', () => {
  const farms = farmsOf(RANKED_FARMER);
  assert.equal(farms.length, 2);
  assert.equal(farms[0].farmSize, '2.5');
  assert.equal(farms[0].lga, 'Kaduna North');
  assert.equal(farms[1].landTenure, 'rented');
  // Reading them off the farmer is what produced "N/A" and "0 ha" for a farmer who has land.
  assert.equal((RANKED_FARMER as any).farmSize, undefined);
  assert.equal((RANKED_FARMER as any).landTenure, undefined);
});

test('a farmer with no farms yields an empty list rather than throwing', () => {
  // The review screen renders every plot, so the absent case has to be a list, not a null.
  assert.deepEqual(farmsOf({ farms: [] }), []);
  assert.deepEqual(farmsOf({}), []);
  assert.deepEqual(farmsOf(undefined), []);
});

test('an id is absent rather than invented when the row has none', () => {
  // handleReview refuses on undefined; an approval applied to nobody is worse than one that fails.
  assert.equal(farmerId({}), undefined);
  assert.equal(farmerId(undefined), undefined);
});
