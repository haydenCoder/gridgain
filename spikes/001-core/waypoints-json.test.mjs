import {test} from 'node:test';
import assert from 'node:assert/strict';
import {greatCircleWaypoints, buildWaypointsJson} from './grid.mjs';

test('waypoints JSON pins the schema', () => {
  const wp = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 4 });
  const r = buildWaypointsJson(wp, { fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 4 });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.waypoints.2');
  assert.equal(r.json.waypoints.length, 5);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed waypoints propagate', () => {
  assert.equal(buildWaypointsJson({ ok: false, reason: 'bad' }, {}).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const j = buildWaypointsJson(
    greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 2 }), {}).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
