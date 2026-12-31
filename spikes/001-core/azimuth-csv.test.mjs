import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, serializeAzimuthCsv} from './grid.mjs';

test('azimuth CSV: fixed header with compass labels per pair', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const csv = serializeAzimuthCsv(matrix.cells);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'from_grid,to_grid,bearing_deg,compass_point');
  assert.equal(lines.length, 5);
  assert.ok(csv.endsWith('\n'));
  assert.ok(lines[2].includes('WNW'), 'JN58gx->IO91wm at 294 deg is WNW');
});

test('empty cells give header only', () => {
  assert.equal(serializeAzimuthCsv([]).trimEnd().split('\n').length, 1);
});

test('non-array rejected without coercion', () => {
  assert.throws(() => serializeAzimuthCsv(null), TypeError);
});
