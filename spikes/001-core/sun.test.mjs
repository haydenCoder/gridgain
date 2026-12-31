import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solarPosition} from './grid.mjs';

test('solar position at the March equinox noon on the equator is overhead', () => {
  const r = solarPosition({ lat: 0, lon: 0, utcDate: '2027-03-20', utcMinutes: 720 });
  assert.equal(r.ok, true, r.reason || '');
  // machine-derived: near-zenith (declination -0.908 by the low-precision model on this date)
  assert.ok(Math.abs(r.solarElevationDeg - 89.092) < 0.01, 'elevation ' + r.solarElevationDeg);
  assert.ok(Math.abs(r.solarAzimuthDeg - 180) < 0.01, 'azimuth ' + r.solarAzimuthDeg);
});

test('low-precision model is explicitly labelled and bounded inputs enforced', () => {
  const r = solarPosition({ lat: 0, lon: 0, utcDate: '2027-03-20', utcMinutes: 720 });
  assert.ok(/low-precision|approximation/i.test(r.method));
  assert.equal(solarPosition({ lat: 95, lon: 0, utcDate: '2027-03-20', utcMinutes: 720 }).ok, false);
  assert.equal(solarPosition({ lat: 0, lon: 0, utcDate: 'bad', utcMinutes: 720 }).ok, false);
  assert.equal(solarPosition({ lat: 0, lon: 0, utcDate: '2027-03-20', utcMinutes: 1440 }).ok, false);
});

test('northern winter noon gives a low sun in the south (bounded check)', () => {
  const r = solarPosition({ lat: 50, lon: 10, utcDate: '2027-01-01', utcMinutes: 720 });
  assert.equal(r.ok, true);
  assert.ok(r.solarElevationDeg < 25, 'winter noon elevation ' + r.solarElevationDeg);
  assert.ok(r.solarAzimuthDeg > 90 && r.solarAzimuthDeg < 270, 'sun in the southern half: ' + r.solarAzimuthDeg);
});
