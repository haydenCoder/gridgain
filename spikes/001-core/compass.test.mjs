import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compassPoint} from './grid.mjs';

test('the 16-point compass rose maps bearing ranges to labels', () => {
  assert.equal(compassPoint(0), 'N');
  assert.equal(compassPoint(22.5), 'NNE');
  assert.equal(compassPoint(45), 'NE');
  assert.equal(compassPoint(90), 'E');
  assert.equal(compassPoint(135), 'SE');
  assert.equal(compassPoint(180), 'S');
  assert.equal(compassPoint(225), 'SW');
  assert.equal(compassPoint(270), 'W');
  assert.equal(compassPoint(315), 'NW');
  assert.equal(compassPoint(359.9), 'N');
});

test('negative and out-of-range bearings normalize into 0-360 first', () => {
  assert.equal(compassPoint(-90), 'W');
  assert.equal(compassPoint(450), 'E');
});

test('non-finite input rejected without coercion', () => {
  assert.equal(compassPoint(NaN), '(invalid)');
  assert.equal(compassPoint(null), '(invalid)');
});
