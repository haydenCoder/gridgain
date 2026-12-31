import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridPrecisionMatches} from './grid.mjs';

test('a 4-char grid contains its own 6-char refinements at the same center cell', () => {
  // JN58gx is inside JN58: same first four chars when uppercase
  const r = gridPrecisionMatches('JN58', 'JN58gx');
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.matches, true);
  assert.equal(r.relationship, 'contains');
});

test('unrelated grids do not match', () => {
  const r = gridPrecisionMatches('JN58', 'IO91wm');
  assert.equal(r.ok, true);
  assert.equal(r.matches, false);
  assert.equal(r.relationship, 'none');
});

test('two 4-char grids are equal or unrelated, never contains', () => {
  const r = gridPrecisionMatches('JN58', 'JN58');
  assert.equal(r.ok, true);
  assert.equal(r.matches, true);
  assert.equal(r.relationship, 'same');
  const r2 = gridPrecisionMatches('JN58', 'JN59');
  assert.equal(r2.matches, false);
  assert.equal(r2.relationship, 'none');
});

test('invalid grids rejected without coercion', () => {
  assert.equal(gridPrecisionMatches('ZZ99', 'JN58gx').ok, false);
  assert.equal(gridPrecisionMatches(null, 'JN58gx').ok, false);
});
