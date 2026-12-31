import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kmToStatuteMiles, gridMatrix} from './grid.mjs';

test('km to statute miles: 1 mile = 1.609344 km exactly', () => {
  assert.ok(Math.abs(kmToStatuteMiles(1.609344) - 1) < 1e-9, 'exact definition');
  assert.ok(Math.abs(kmToStatuteMiles(808.455) - 502.3) < 0.1, 'grid distance conversion');
});

test('the matrix distance converts consistently', () => {
  const r = gridMatrix(['JN58gx', 'IO91wm']);
  const pair = r.cells.find(c => c.from === 'JN58gx' && c.to === 'IO91wm');
  // 808.455 / 1.609344 = 502.392 mi
  assert.ok(Math.abs(pair.distanceMi - 502.351) < 0.01, 'mi ' + pair.distanceMi);
});

test('invalid input rejected without coercion', () => {
  assert.equal(kmToStatuteMiles('x'), null);
  assert.equal(kmToStatuteMiles(NaN), null);
});
