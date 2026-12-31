import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridSolarElevation} from './grid.mjs';

test('gridSolarElevation accepts a grid string directly', () => {
  const r = gridSolarElevation('JN58gx', '2027-01-01', 720);
  assert.equal(r.ok, true, r.reason || '');
  // machine-pinned: 17.387 deg at noon UTC (the model's field is solarElevationDeg)
  assert.ok(Math.abs(r.solarElevationDeg - 17.387) < 0.01, 'elevation ' + r.solarElevationDeg);
  assert.ok(/low-precision/i.test(r.method));
});

test('invalid grid/date/minute rejected without coercion', () => {
  assert.equal(gridSolarElevation('ZZ99zz', '2027-01-01', 720).ok, false);
  assert.equal(gridSolarElevation('JN58gx', 'bad', 720).ok, false);
  assert.equal(gridSolarElevation('JN58gx', '2027-01-01', 1440).ok, false);
  assert.equal(gridSolarElevation(null, '2027-01-01', 720).ok, false);
});
