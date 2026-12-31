import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayLengthMinutes, gridDayLength} from './grid.mjs';

test('dayLengthMinutes is sunset minus sunrise for normal states', () => {
  const r = dayLengthMinutes({ sunriseMinutes: 435, sunsetMinutes: 921, state: 'normal' });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.dayLengthMinutes, 486);
});

test('polar states have no day length (null)', () => {
  const r = dayLengthMinutes({ sunriseMinutes: null, sunsetMinutes: null, state: 'polar day' });
  assert.equal(r.ok, true);
  assert.equal(r.dayLengthMinutes, null);
  const r2 = dayLengthMinutes({ sunriseMinutes: null, sunsetMinutes: null, state: 'polar night' });
  assert.equal(r2.dayLengthMinutes, null);
});

test('invalid shape rejected without coercion', () => {
  assert.equal(dayLengthMinutes(null).ok, false);
  assert.equal(dayLengthMinutes({}).ok, false);
});

test('gridDayLength wraps the core for a grid string', () => {
  const r = gridDayLength('JN58gx', '2027-01-01');
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.dayLengthMinutes, 486);  // 921 - 435, machine-pinned
});
