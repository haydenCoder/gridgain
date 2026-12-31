import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridResolutionLabel} from './grid.mjs';

test('4/6 char grids get their resolution labels; 8 char is outside the bounded profile', () => {
  assert.equal(gridResolutionLabel('JN58').label, 'field+square');
  assert.equal(gridResolutionLabel('JN58gx').label, 'field+square+subsquare');
  // the bounded parser only accepts 4 or 6 characters, so 8 char is rejected
  assert.equal(gridResolutionLabel('JN58gx37').ok, false);
});

test('invalid grids rejected without coercion', () => {
  assert.equal(gridResolutionLabel('ZZ99zz').ok, false);
  assert.equal(gridResolutionLabel(null).ok, false);
});
