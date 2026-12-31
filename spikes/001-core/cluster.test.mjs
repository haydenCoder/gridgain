import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clusterGrids} from './grid.mjs';

test('grids sharing the 4-char square cluster together', () => {
  const r = clusterGrids(['JN58gx', 'JN58hw', 'JN59aa', 'IO91wm']);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.clusters.length, 3);
  const jn = r.clusters.find(c => c.square === 'JN58');
  assert.equal(jn.members.length, 2);
  const jn59 = r.clusters.find(c => c.square === 'JN59');
  assert.equal(jn59.members.length, 1);
  const io = r.clusters.find(c => c.square === 'IO91');
  assert.equal(io.members.length, 1);
});

test('clusters are sorted by square name and members keep entry order', () => {
  const r = clusterGrids(['IO91wm', 'JN58gx', 'JN58hw']);
  const squares = r.clusters.map(c => c.square);
  assert.deepEqual(squares, ['IO91', 'JN58']);
  const jn = r.clusters.find(c => c.square === 'JN58');
  assert.deepEqual(jn.members, ['JN58gx', 'JN58hw']);
});

test('single grids form singleton clusters', () => {
  const r = clusterGrids(['JN58gx']);
  assert.equal(r.clusters.length, 1);
  assert.equal(r.clusters[0].members.length, 1);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(clusterGrids(['JN58gx', 'ZZ99zz']).ok, false);
  assert.equal(clusterGrids([]).ok, false);
});
