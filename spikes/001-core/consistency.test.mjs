import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, greatCircleWaypoints, pathConsistency} from './grid.mjs';

test('consistency: waypoint path length matches the matrix distance within tolerance', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const wp = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'IO91wm', steps: 16 });
  const r = pathConsistency({ matrix, waypoints: wp, fromGrid: 'JN58gx', toGrid: 'IO91wm' });
  assert.equal(r.ok, true, r.reason || '');
  const pair = matrix.cells.find(c => c.from === 'JN58gx' && c.to === 'IO91wm');
  // polyline length approximates the great-circle distance; coarse steps under-measure
  assert.ok(r.pathLengthKm <= pair.distanceKm + 1, 'path <= distance+1');
  assert.ok(r.pathLengthKm > pair.distanceKm * 0.98, 'path close to distance');
  assert.equal(r.consistent, true);
});

test('the same grid pair at both ends (zero distance) is trivially consistent', () => {
  const matrix = gridMatrix(['JN58gx']);
  const wp = greatCircleWaypoints({ fromGrid: 'JN58gx', toGrid: 'JN58gx', steps: 4 });
  const r = pathConsistency({ matrix, waypoints: wp, fromGrid: 'JN58gx', toGrid: 'JN58gx' });
  assert.equal(r.ok, true);
  assert.equal(r.pathLengthKm, 0);
  assert.equal(r.consistent, true);
});

test('missing sub-results rejected without coercion', () => {
  assert.equal(pathConsistency({}).ok, false);
  const matrix = gridMatrix(['JN58gx']);
  assert.equal(pathConsistency({ matrix }).ok, false);
});
