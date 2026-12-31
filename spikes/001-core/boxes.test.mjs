import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boxesForGrids, serializeBoxesCsv} from './grid.mjs';

test('boxes returns one bounded box per valid grid with exact margins', () => {
  const r = boxesForGrids(['JN58gx', 'IO91wm']);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.boxes.length, 2);
  const jn = r.boxes.find(b => b.grid === 'JN58gx');
  // machine-derived 0.1.0 fixture values
  assert.ok(Math.abs(jn.minLat - 48.958333) < 1e-6, 'minLat ' + jn.minLat);
  assert.ok(Math.abs(jn.maxLat - 49.0) < 1e-6, 'maxLat ' + jn.maxLat);
  assert.ok(Math.abs(jn.minLon - 10.5) < 1e-6, 'minLon ' + jn.minLon);
  assert.ok(Math.abs(jn.maxLon - 10.583333) < 1e-6, 'maxLon ' + jn.maxLon);
});

test('any invalid grid rejects the whole set without coercion', () => {
  assert.equal(boxesForGrids(['JN58gx', 'ZZ99zz']).ok, false);
});

test('CSV export: header + one row per grid, deterministic order as entered', () => {
  const r = boxesForGrids(['JN58gx', 'IO91wm']);
  const csv = serializeBoxesCsv(r.boxes);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'grid,min_lat,max_lat,min_lon,max_lon');
  assert.equal(lines.length, 3);
  assert.ok(csv.endsWith('\n'));
  assert.ok(lines[1].startsWith('JN58gx,'));
});

test('empty and non-array inputs rejected', () => {
  assert.equal(boxesForGrids([]).ok, false);
  assert.equal(boxesForGrids('nope').ok, false);
});
