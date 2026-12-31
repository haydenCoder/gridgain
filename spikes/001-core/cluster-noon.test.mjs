import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clusterGrids, clusterNoonElevations} from './grid.mjs';

test('cluster noon elevations: one row per cluster with its first member elevation', () => {
  const clusters = clusterGrids(['JN58gx', 'JN58hw', 'IO91wm']);
  const r = clusterNoonElevations(clusters, '2027-01-01');
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.rows.length, 2);
  const jn = r.rows.find(x => x.square === 'JN58');
  assert.ok(Number.isFinite(jn.elevationDeg), 'JN58 elevation finite');
  // machine: JN58gx noon UTC elevation is 17.387
  assert.ok(Math.abs(jn.elevationDeg - 17.387) < 0.02, 'JN58 elevation ' + jn.elevationDeg);
  const io = r.rows.find(x => x.square === 'IO91');
  // London noon UTC on Jan 1: slightly lower than Munich but still positive
  assert.ok(io.elevationDeg > 0 && io.elevationDeg < 20, 'IO91 elevation ' + io.elevationDeg);
});

test('failed clusters propagate', () => {
  assert.equal(clusterNoonElevations({ ok: false, reason: 'bad' }, '2027-01-01').ok, false);
});
