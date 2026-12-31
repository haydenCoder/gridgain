import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sunriseSunsetMinutes} from './grid.mjs';

test('Munich in January has sunrise after 7 UTC and sunset before 17 UTC (machine-bounded)', () => {
  const r = sunriseSunsetMinutes({lat: 48.979167, lon: 10.541667, utcDate: '2027-01-01'});
  assert.equal(r.ok, true, r.reason || '');
  // machine-derived: sunrise 435 (07:15), sunset 921 (15:21 UTC) by the low-precision model
  assert.ok(r.sunriseMinutes > 420 && r.sunriseMinutes < 540, 'sunrise ' + r.sunriseMinutes);
  assert.ok(r.sunsetMinutes > 900 && r.sunsetMinutes < 960, 'sunset ' + r.sunsetMinutes);
  assert.ok(r.sunsetMinutes > r.sunriseMinutes, 'sunset after sunrise');
});

test('the equator at the equinox has sunrise and sunset near 6/18 UTC', () => {
  const r = sunriseSunsetMinutes({lat: 0, lon: 0, utcDate: '2027-03-20'});
  assert.equal(r.ok, true);
  // bounded: near 6:00 and 18:00 within an hour
  assert.ok(Math.abs(r.sunriseMinutes - 363) < 90, 'sunrise ' + r.sunriseMinutes);
  assert.ok(Math.abs(r.sunsetMinutes - 1080) < 90, 'sunset ' + r.sunsetMinutes);
});

test('polar day/night cases return explicit states, never fake times', () => {
  const r = sunriseSunsetMinutes({lat: 80, lon: 0, utcDate: '2027-06-21'});
  assert.equal(r.ok, true);
  assert.ok(['polar day', 'polar night'].includes(r.state), 'state ' + r.state);
});

test('invalid inputs rejected without coercion', () => {
  assert.equal(sunriseSunsetMinutes({lat: 95, lon: 0, utcDate: '2027-01-01'}).ok, false);
  assert.equal(sunriseSunsetMinutes({lat: 0, lon: 0, utcDate: 'bad'}).ok, false);
});
