import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, bucketContacts, bucketMatrixConsistency} from './grid.mjs';

test('a consistent bucket/matrix pair reports zero violations', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const buckets = bucketContacts([
    { band: '20m', distanceM: 808455 },
    { band: '40m', distanceM: 808455 },
  ]);
  const r = bucketMatrixConsistency({ matrix, buckets });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.violations, 0);
  assert.equal(r.consistent, true);
});

test('a bucket row exceeding the matrix max distance is a violation', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const buckets = bucketContacts([
    { band: '20m', distanceM: 5_000_000 },
  ]);
  const r = bucketMatrixConsistency({ matrix, buckets });
  assert.equal(r.ok, true);
  assert.equal(r.violations, 1);
  assert.equal(r.consistent, false);
  assert.match(r.details[0], /exceeds/);
});

test('failed sub-results propagate', () => {
  assert.equal(bucketMatrixConsistency({}).ok, false);
});
