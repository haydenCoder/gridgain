import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kmToNauticalMiles, gridMatrix} from './grid.mjs';

test('km to nautical miles: 1 NM = 1.852 km exactly', () => {
  assert.ok(Math.abs(kmToNauticalMiles(1.852) - 1) < 1e-9, 'exact definition');
  assert.ok(Math.abs(kmToNauticalMiles(808.455) - 436.5) < 0.1, 'grid distance conversion');
});

test('the matrix distance converts consistently', () => {
  const r = gridMatrix(['JN58gx', 'IO91wm']);
  const pair = r.cells.find(c => c.from === 'JN58gx' && c.to === 'IO91wm');
  // 808.455 km / 1.852 = 436.50 NM
  assert.ok(Math.abs(pair.distanceNm - 436.531) < 0.01, 'NM ' + pair.distanceNm);
});

test('invalid input rejected without coercion', () => {
  assert.equal(kmToNauticalMiles('x'), null);
  assert.equal(kmToNauticalMiles(NaN), null);
});
