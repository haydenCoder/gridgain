import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix} from './grid.mjs';

test('case-insensitive duplicates collapse to one entry, preserving the first spelling', () => {
  const r = gridMatrix(['JN58gx', 'jn58gx', 'IO91wm']);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.cells.length, 4); // 2 unique grids -> 2x2
  assert.deepEqual(r.grids, ['JN58gx', 'IO91wm']);
});

test('duplicates across case are reported in the result', () => {
  const r = gridMatrix(['JN58gx', 'jn58gx']);
  assert.equal(r.ok, true);
  assert.equal(r.duplicatesRemoved, 1);
});

test('no duplicates leaves the count at zero', () => {
  const r = gridMatrix(['JN58gx', 'IO91wm']);
  assert.equal(r.duplicatesRemoved, 0);
});
