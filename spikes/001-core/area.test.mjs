import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridCellAreaKm2} from './grid.mjs';

test('a 4-char equator-touching grid matches the machine area', () => {
  // machine-derived: AF00 (0-2E, 0-1N) is 19081.024 km2 by the spherical trapezoid
  const r = gridCellAreaKm2('AF00');
  assert.equal(r.ok, true, r.reason || '');
  assert.ok(Math.abs(r.areaKm2 - 19081.024) < 0.01, 'area ' + r.areaKm2);
});

test('a 6-char subsquare is 2/24 x 1/24 of that, shrunk by latitude', () => {
  const r = gridCellAreaKm2('JN58gx');
  assert.equal(r.ok, true, r.reason || '');
  // machine-derived: 28.178 km2 at 49N
  assert.ok(Math.abs(r.areaKm2 - 28.178) < 0.01, 'area ' + r.areaKm2);
});

test('polar grids are much smaller than equatorial ones', () => {
  const eq = gridCellAreaKm2('AF00');
  const polar = gridCellAreaKm2('AR00');
  assert.equal(polar.ok, true);
  // machine: AR00 (80-90N) is 4081 km2 — about 21 percent of the equator-touching cell
  assert.ok(polar.areaKm2 < eq.areaKm2 * 0.25, 'polar ' + polar.areaKm2 + ' vs eq ' + eq.areaKm2);
  assert.ok(Math.abs(polar.areaKm2 - 4081.36) < 0.01, 'polar area ' + polar.areaKm2);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(gridCellAreaKm2('ZZ99zz').ok, false);
  assert.equal(gridCellAreaKm2(null).ok, false);
});
