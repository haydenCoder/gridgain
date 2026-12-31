import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMidpoint, buildMidpointJson} from './grid.mjs';

test('midpoint JSON pins the schema', () => {
  const mid = gridMidpoint('JN58gx', 'IO91wm');
  const r = buildMidpointJson(mid, { fromGrid: 'JN58gx', toGrid: 'IO91wm' });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.midpoint.1');
  assert.ok(Math.abs(r.json.lat - 50.372075) < 1e-6, 'lat ' + r.json.lat);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed midpoint propagates', () => {
  assert.equal(buildMidpointJson({ ok: false, reason: 'bad' }, {}).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const j = buildMidpointJson(gridMidpoint('JN58gx', 'IO91wm'), {}).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
