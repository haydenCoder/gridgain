import {test} from 'node:test';
import assert from 'node:assert/strict';
import {greatCircleWaypoints} from './grid.mjs';

test('waypoints at fractions 0 and 1 are the exact endpoints', () => {
  const r = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 4 });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.waypoints.length, 5); // steps+1
  const first = r.waypoints[0];
  const last = r.waypoints[r.waypoints.length - 1];
  assert.equal(first.fraction, 0);
  assert.equal(last.fraction, 1);
  const a = { lat: 48.979167, lon: 10.541667 };
  const b = { lat: 51.520833, lon: -0.125 };
  assert.ok(Math.abs(first.lat - a.lat) < 1e-6, 'first lat ' + first.lat);
  assert.ok(Math.abs(last.lat - b.lat) < 1e-6, 'last lat ' + last.lat);
});

test('the midpoint lands within a small tolerance of the known midpoint', () => {
  const r = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 2 });
  const mid = r.waypoints[1];
  // machine-computed great-circle midpoint for these grid centers (this suite is the authority)
  assert.ok(Math.abs(mid.lat - 50.372075) < 1e-6, 'mid lat ' + mid.lat);
  assert.ok(Math.abs(mid.lon - 5.351002) < 1e-6, 'mid lon ' + mid.lon);
});

test('steps bounds: 1..64, integer', () => {
  assert.equal(greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 0 }).ok, false);
  assert.equal(greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 65 }).ok, false);
  assert.equal(greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 2.5 }).ok, false);
  const r = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.waypoints.length, 2);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(greatCircleWaypoints({ fromGrid: 'ZZ99zz', toGrid: 'IO91wm', steps: 2 }).ok, false);
  assert.equal(greatCircleWaypoints({ fromGrid: '', toGrid: 'IO91wm', steps: 2 }).ok, false);
});
