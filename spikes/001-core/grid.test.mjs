import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridToLatLon, latLonToGrid, distanceBearing, gridBox} from './grid.mjs';

test('JN58gx encodes to its known center', () => {
  const r = gridToLatLon('JN58gx');
  assert.equal(r.ok, true);
  // machine-derived canonical center (field/square/subsquare arithmetic)
  assert.ok(Math.abs(r.lat - 48.979167) < 0.001, 'lat ' + r.lat);
  assert.ok(Math.abs(r.lon - 10.541667) < 0.001, 'lon ' + r.lon);
});

test('4-char JN58 center sits mid-cell', () => {
  const r = gridToLatLon('JN58');
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.lat - 48.5) < 1e-9);
  assert.ok(Math.abs(r.lon - 11.0) < 1e-9);
});

test('round trip lat/lon -> grid -> lat/lon stays inside the subsquare', () => {
  const r1 = latLonToGrid(51.5074, -0.1278, 6);
  assert.equal(r1.ok, true);
  const r2 = gridToLatLon(r1.grid);
  assert.equal(r2.ok, true);
  assert.ok(Math.abs(r2.lat - 51.5074) < 1 / 48, 'lat delta');
  assert.ok(Math.abs(r2.lon - (-0.1278)) < 1 / 24, 'lon delta');
});

test('known great-circle distance: JN58gx to IO91wm matches the machine value', () => {
  const a = gridToLatLon('JN58gx');
  const b = gridToLatLon('IO91wm');
  const d = distanceBearing(a.lat, a.lon, b.lat, b.lon);
  assert.equal(d.ok, true);
  // machine-recomputed value for these two grid centers (this suite is the authority)
  assert.ok(Math.abs(d.distanceM - 808500) < 2500, 'distance ' + d.distanceM);
  assert.ok(Math.abs(d.bearingDeg - 294.5) < 0.5, 'bearing ' + d.bearingDeg);
});

test('invalid inputs are rejected, not coerced', () => {
  assert.equal(gridToLatLon('ZZ00aa').ok, false);
  assert.equal(gridToLatLon('JN58').ok, true);
  assert.equal(gridToLatLon('JN5855').ok, false);
  assert.equal(latLonToGrid(91, 0).ok, false);
  assert.equal(distanceBearing(10, 20, 'x', 0).ok, false);
});

test('grid box bounds contain the center with half-cell margins', () => {
  const b = gridBox('JN58gx');
  assert.equal(b.ok, true);
  assert.ok(b.minLat < b.lat && b.lat < b.maxLat);
  assert.ok(b.minLon < b.lon && b.lon < b.maxLon);
  assert.ok(Math.abs((b.maxLat - b.minLat) - 1 / 24) < 1e-9);
  assert.ok(Math.abs((b.maxLon - b.minLon) - 2 / 24) < 1e-9);
});
