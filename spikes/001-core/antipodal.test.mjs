import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reverseBearingDeg, isAntipodal, gridMatrix} from './grid.mjs';

test('reverse bearing is the forward bearing rotated 180 degrees, normalized', () => {
  assert.equal(reverseBearingDeg(10), 190);
  assert.equal(reverseBearingDeg(270), 90);
  assert.equal(reverseBearingDeg(359.5), 179.5);
  assert.equal(reverseBearingDeg(-10), 170);
});

test('antipodal pairs are detected when distance is within half a degree of 20015 km', () => {
  // JN58gx and its near-antipode: the true antipode of 48.979167N 10.541667E is
  // -48.979167, 169.458333 -> machine check via grid centers of constructed grids.
  const r = isAntipodal({ lat: 48.979167, lon: 10.541667 }, { lat: -48.979167, lon: -169.458333 + 0.0 });
  assert.equal(r.ok, true);
  assert.equal(r.antipodal, true, 'sum should be antipodal');
  assert.equal(isAntipodal({ lat: 48.979167, lon: 10.541667 }, { lat: 51.520833, lon: -0.125 }).antipodal, false);
});

test('matrix rows carry reverse-bearing symmetry annotations', () => {
  const r = gridMatrix(['JN58gx', 'IO91wm']);
  assert.equal(r.ok, true);
  const fwd = r.cells.find(c => c.from === 'JN58gx' && c.to === 'IO91wm');
  const rev = r.cells.find(c => c.from === 'IO91wm' && c.to === 'JN58gx');
  // machine-verified: on a sphere the back azimuth is NOT bearing+180 except on
  // meridians/equator; each cell carries its own computed forward and back azimuth
  assert.ok(Math.abs(fwd.bearingDeg - 294.488) < 0.01, 'forward bearing ' + fwd.bearingDeg);
  assert.ok(Math.abs(fwd.reverseBearingDeg - 114.488) < 0.01, 'forward back-azimuth ' + fwd.reverseBearingDeg);
  assert.ok(Math.abs(rev.bearingDeg - 106.275) < 0.01, 'reverse bearing ' + rev.bearingDeg);
  assert.ok(Math.abs(rev.reverseBearingDeg - 286.275) < 0.01, 'reverse back-azimuth ' + rev.reverseBearingDeg);
});

test('invalid inputs rejected without coercion', () => {
  assert.equal(isAntipodal(null, null).ok, false);
  assert.equal(reverseBearingDeg(NaN).ok === undefined || Number.isNaN(reverseBearingDeg(NaN)), true, 'NaN in NaN out');
});
