import {test} from 'node:test';
import assert from 'node:assert/strict';
import {greatCircleWaypoints, serializeWaypointsCsv} from './grid.mjs';

test('waypoint CSV: header + one row per fraction, deterministic', () => {
  const r = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 4 });
  const csv = serializeWaypointsCsv(r.waypoints);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'fraction,lat_deg,lon_deg');
  assert.equal(lines.length, 6);
  assert.ok(csv.endsWith('\n'));
  assert.ok(lines[1].startsWith('0.000000,'));
});

test('fraction values are exact i/steps decimals', () => {
  const r = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 4 });
  const csv = serializeWaypointsCsv(r.waypoints);
  const fractions = csv.trimEnd().split('\n').slice(1).map(l => l.split(',')[0]);
  assert.deepEqual(fractions, ['0.000000', '0.250000', '0.500000', '0.750000', '1.000000']);
});

test('rejects wrong shapes without coercion', () => {
  assert.throws(() => serializeWaypointsCsv(null), TypeError);
  assert.throws(() => serializeWaypointsCsv('nope'), TypeError);
});
