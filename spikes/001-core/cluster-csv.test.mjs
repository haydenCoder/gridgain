import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clusterGrids, serializeClustersCsv} from './grid.mjs';

test('clusters CSV: fixed header, one row per member with its square', () => {
  const r = clusterGrids(['JN58gx', 'JN58hw', 'IO91wm']);
  const csv = serializeClustersCsv(r.clusters);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'square,grid');
  assert.equal(lines.length, 4);
  assert.ok(csv.endsWith('\n'));
  assert.ok(lines.includes('JN58,JN58gx'));
});

test('empty clusters give header only', () => {
  const csv = serializeClustersCsv([]);
  assert.equal(csv.trimEnd().split('\n').length, 1);
});

test('non-array rejected without coercion', () => {
  assert.throws(() => serializeClustersCsv(null), TypeError);
});
