import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridBoxesOverlap} from './grid.mjs';

test('adjacent grid cells (sharing an edge) overlap at the boundary', () => {
  // JN59ga is the subsquare directly north of JN58gx (same lon column, lat x wraps to a)
  const r = gridBoxesOverlap('JN58gx', 'JN59ga');
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.overlap, true, 'edge-sharing cells touch at the boundary');
  assert.equal(r.touchOnly, true, 'they touch but do not overlap in area');
});

test('distant grids do not overlap at all', () => {
  const r = gridBoxesOverlap('JN58gx', 'IO91wm');
  assert.equal(r.ok, true);
  assert.equal(r.overlap, false);
  assert.equal(r.touchOnly, false);
});

test('identical grids fully overlap', () => {
  const r = gridBoxesOverlap('JN58gx', 'JN58gx');
  assert.equal(r.ok, true);
  assert.equal(r.overlap, true);
  assert.equal(r.touchOnly, false);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(gridBoxesOverlap('JN58gx', 'ZZ99zz').ok, false);
  assert.equal(gridBoxesOverlap(null, 'JN58gx').ok, false);
});
