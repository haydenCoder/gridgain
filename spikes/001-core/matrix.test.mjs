import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, serializeMatrixCsv} from './grid.mjs';

const grids = ['JN58gx', 'IO91wm', 'FN31pr'];

test('matrix is symmetric with zero diagonal and matches the pairwise machine values', () => {
  const r = gridMatrix(grids);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.cells.length, 9);
  const pair = r.cells.find(c => c.from === 'JN58gx' && c.to === 'IO91wm');
  // machine value from the 0.1.0 fixture: 808.455 km at 294.488 deg
  assert.ok(Math.abs(pair.distanceKm - 808.455) < 0.01, 'distance ' + pair.distanceKm);
  assert.ok(Math.abs(pair.bearingDeg - 294.488) < 0.01, 'bearing ' + pair.bearingDeg);
  const diag = r.cells.find(c => c.from === 'FN31pr' && c.to === 'FN31pr');
  assert.equal(diag.distanceKm, 0);
  const rev = r.cells.find(c => c.from === 'IO91wm' && c.to === 'JN58gx');
  assert.ok(Math.abs(rev.distanceKm - pair.distanceKm) < 0.01);
  assert.ok(Math.abs((rev.bearingDeg - pair.bearingDeg)) > 90, 'reverse bearing differs substantially');
});

test('invalid grid anywhere rejects the whole matrix without coercion', () => {
  const r = gridMatrix(['JN58gx', 'ZZ00aa']);
  assert.equal(r.ok, false);
  assert.match(r.reason, /invalid grid/i);
});

test('CSV export: header + one row per ordered pair, deterministic', () => {
  const r = gridMatrix(['JN58gx', 'IO91wm']);
  const csv = serializeMatrixCsv(r.cells);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'from_grid,to_grid,distance_km,bearing_deg');
  assert.equal(lines.length, 5);
  assert.ok(csv.endsWith('\n'));
});

test('single-grid matrix is just the diagonal', () => {
  const r = gridMatrix(['JN58gx']);
  assert.equal(r.ok, true);
  assert.equal(r.cells.length, 1);
  assert.equal(r.cells[0].distanceKm, 0);
});

test('empty and non-array inputs are rejected', () => {
  assert.equal(gridMatrix([]).ok, false);
  assert.equal(gridMatrix('nope').ok, false);
});
