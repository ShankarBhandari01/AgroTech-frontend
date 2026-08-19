/**
 * Checks describeActivity, which turns a stored audit row into the line an admin reads.
 * Run with `npm test`.
 *
 * node:test + node:assert, matching the other suites. Imports are relative because Node does not
 * read tsconfig `paths`.
 *
 * Worth testing because the input is a database row that has changed shape twice. Rows written
 * before the enrichment landed carry an HTTP verb and nothing else; rows written since carry an
 * action type, a label and a JSON diff. Both have to render as something a person can read, and
 * the failure mode of getting it wrong is a blank line in an audit trail — which looks like
 * "nothing happened" rather than like a bug.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeActivity } from '../src/lib/activity/describe-activity.ts';

test('reads as a sentence about what someone did', () => {
  const { sentence } = describeActivity({
    actionType: 'APPROVE',
    entityType: 'farmer',
    entityLabel: 'Musa Ibrahim',
  });
  assert.equal(sentence, 'Approved farmer Musa Ibrahim');
});

test('underscores and hyphens in the entity type never reach the reader', () => {
  const { sentence } = describeActivity({
    actionType: 'UPDATE',
    entityType: 'EXTENSION_WORKER',
    entityLabel: 'Aisha Bello',
  });
  assert.equal(sentence, 'Updated extension worker Aisha Bello');
});

test('a pre-enrichment row still says something', () => {
  // What every row in production looked like before the capture work landed.
  const { sentence, changes, provenance } = describeActivity({ action: 'POST' });
  assert.equal(sentence, 'Post');
  assert.deepEqual(changes, []);
  assert.equal(provenance, '');
});

test('an empty row does not render a blank line', () => {
  assert.equal(describeActivity({}).sentence, 'Activity');
});

test('colour follows consequence, not category', () => {
  assert.equal(describeActivity({ actionType: 'APPROVE' }).tone, 'positive');
  assert.equal(describeActivity({ actionType: 'REJECT' }).tone, 'negative');
  assert.equal(describeActivity({ actionType: 'DELETE' }).tone, 'negative');
  // Views dominate by volume; if they did not recede the panel would be worse, not richer.
  assert.equal(describeActivity({ actionType: 'VIEW' }).tone, 'quiet');
});

test('a failed attempt reads as negative whatever was attempted', () => {
  assert.equal(describeActivity({ actionType: 'LOGIN', status: 'FAILED' }).tone, 'negative');
  assert.equal(describeActivity({ actionType: 'DELETE', status: 'FAILED' }).tone, 'negative');
});

test('a failure says it failed rather than relying on the colour', () => {
  // The bug this replaced: a refused sign-in rendered as "Signed in" in red. Styling must never
  // carry a meaning the sentence contradicts — least of all in an audit trail.
  assert.equal(describeActivity({ actionType: 'LOGIN', status: 'FAILED' }).sentence, 'Sign-in failed');
  assert.equal(
    describeActivity({ actionType: 'APPROVE', entityType: 'farmer', entityLabel: 'Musa Ibrahim', status: 'FAILED' }).sentence,
    'Failed to approve farmer Musa Ibrahim'
  );
  // An action with no entry in the table still has to admit the failure.
  assert.equal(describeActivity({ actionType: 'ARCHIVE', status: 'FAILED' }).sentence, 'Archive failed');
});

test('a successful row is unaffected by the failure wording', () => {
  assert.equal(describeActivity({ actionType: 'LOGIN', status: 'SUCCESS' }).sentence, 'Signed in');
});

test('an unknown action falls back rather than disappearing', () => {
  const { sentence, tone } = describeActivity({ actionType: 'ARCHIVE', entityType: 'farm' });
  assert.equal(sentence, 'Archive farm');
  assert.equal(tone, 'notable');
});

test('the diff surfaces only what changed, in reading order', () => {
  const { changes } = describeActivity({
    actionType: 'APPROVE',
    changes: JSON.stringify({
      verificationStatus: { from: 'PENDING', to: 'APPROVED' },
      reviewedBy: { from: null, to: 'admin@example.com' },
    }),
  });
  assert.deepEqual(changes, [
    { field: 'verification status', from: 'PENDING', to: 'APPROVED' },
    { field: 'reviewed by', from: '—', to: 'admin@example.com' },
  ]);
});

test('a malformed diff costs the diff, not the row', () => {
  const { sentence, changes } = describeActivity({
    actionType: 'UPDATE',
    entityType: 'farmer',
    changes: '{not json',
  });
  assert.equal(sentence, 'Updated farmer');
  assert.deepEqual(changes, []);
});

test('provenance reads as a place and a device, not a header dump', () => {
  const { provenance } = describeActivity({
    ipAddress: '41.58.120.9',
    geoCity: 'Kaduna',
    geoCountry: 'NG',
    browserName: 'Chrome',
    osName: 'Android',
  });
  assert.equal(provenance, '41.58.120.9 · Kaduna, NG · Chrome on Android');
});

test('partial geolocation does not leave dangling separators', () => {
  // A geolocation lookup that fails soft writes null geo_* and keeps the row — the common case.
  assert.equal(describeActivity({ ipAddress: '41.58.120.9' }).provenance, '41.58.120.9');
  assert.equal(
    describeActivity({ ipAddress: '41.58.120.9', geoCountry: 'NG' }).provenance,
    '41.58.120.9 · NG'
  );
});
