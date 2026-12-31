import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clusterGrids, buildClustersJson} from './grid.mjs';

test('clusters JSON pins the schema', () => {
  const clusters = clusterGrids(['JN58gx', 'JN58hw', 'IO91wm']);
  const r = buildClustersJson(clusters);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.clusters.1');
  assert.equal(r.json.clusters.length, 2);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed clusters result propagates', () => {
  const r = buildClustersJson({ ok: false, reason: 'bad' });
  assert.equal(r.ok, false);
  assert.match(r.reason, /bad/);
});

test('the JSON survives a stringify round trip', () => {
  const clusters = clusterGrids(['JN58gx']);
  const j = buildClustersJson(clusters).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
