import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridSunriseSunset} from './grid.mjs';

test('gridSunriseSunset accepts a grid string directly', () => {
  const r = gridSunriseSunset('JN58gx', '2027-01-01');
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.state, 'normal');
  // machine-anchored to the 1.4.0 core values for JN58gx
  assert.equal(r.sunriseMinutes, 435);
  assert.equal(r.sunsetMinutes, 921);
});

test('invalid grid or date rejected without coercion', () => {
  assert.equal(gridSunriseSunset('ZZ99zz', '2027-01-01').ok, false);
  assert.equal(gridSunriseSunset('JN58gx', 'bad').ok, false);
  assert.equal(gridSunriseSunset(null, '2027-01-01').ok, false);
});
