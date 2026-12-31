import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clusterGrids, clusterNoonElevations, buildClusterNoonJson} from './grid.mjs';

test('cluster-noon JSON pins the schema', () => {
  const clusters = clusterGrids(['JN58gx', 'JN58hw', 'IO91wm']);
  const noon = clusterNoonElevations(clusters, '2027-01-01');
  const r = buildClusterNoonJson(noon);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.cluster-noon.1');
  assert.equal(r.json.rows.length, 2);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed noon result propagates', () => {
  assert.equal(buildClusterNoonJson({ ok: false, reason: 'bad' }).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const j = buildClusterNoonJson(
    clusterNoonElevations(clusterGrids(['JN58gx']), '2027-01-01')).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
