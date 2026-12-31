import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, buildAzimuthJson} from './grid.mjs';

test('azimuth JSON pins the schema with compass labels', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const r = buildAzimuthJson(matrix.cells);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.azimuth.1');
  assert.equal(r.json.cells.length, 4);
  assert.ok(r.json.cells[1].compassPoint === 'WNW');
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed matrix propagates', () => {
  assert.equal(buildAzimuthJson({ ok: false, reason: 'bad' }).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const j = buildAzimuthJson(gridMatrix(['JN58gx']).cells).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
