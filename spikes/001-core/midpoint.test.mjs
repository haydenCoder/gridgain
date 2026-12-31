import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMidpoint} from './grid.mjs';

test('gridMidpoint matches the machine value for JN58gx-IO91wm', () => {
  const r = gridMidpoint('JN58gx', 'IO91wm');
  assert.equal(r.ok, true, r.reason || '');
  // machine-pinned in 0.6.0 waypoints: 50.372075 N, 5.351002 E
  assert.ok(Math.abs(r.lat - 50.372075) < 1e-6, 'lat ' + r.lat);
  assert.ok(Math.abs(r.lon - 5.351002) < 1e-6, 'lon ' + r.lon);
});

test('identical grids give the same midpoint', () => {
  const r = gridMidpoint('JN58gx', 'JN58gx');
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.lat - 48.979167) < 1e-6, 'lat ' + r.lat);
  assert.ok(Math.abs(r.lon - 10.541667) < 1e-6, 'lon ' + r.lon);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(gridMidpoint('ZZ99zz', 'IO91wm').ok, false);
  assert.equal(gridMidpoint(null, 'IO91wm').ok, false);
});
