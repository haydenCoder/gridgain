import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, bucketContacts, markAntipodalPairs, buildFullAnalysisJson} from './grid.mjs';

test('the full analysis pins schema 2 with every section present', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const marked = markAntipodalPairs(matrix);
  const buckets = bucketContacts([{ band: '20m', distanceM: 808455 }]);
  const r = buildFullAnalysisJson({ grids: ['JN58gx', 'IO91wm'], marked, buckets });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.full.2');
  assert.ok(r.json.matrix, 'matrix section');
  assert.ok(r.json.buckets, 'buckets section');
  assert.equal(r.json.antipodalCount, 0);
  assert.ok(r.json.limitations.some(l => /not a propagation prediction/i.test(l)));
});

test('failed sub-results propagate without coercion', () => {
  assert.equal(buildFullAnalysisJson({ grids: ['JN58gx'], marked: { ok: false, reason: 'm' }, buckets: { ok: true, rows: [], skipped: 0 } }).ok, false);
  assert.equal(buildFullAnalysisJson({ grids: ['JN58gx'], marked: { ok: true, cells: [], antipodalCount: 0 }, buckets: { ok: false, reason: 'b' } }).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const j = buildFullAnalysisJson({
    grids: ['JN58gx', 'IO91wm'],
    marked: markAntipodalPairs(matrix),
    buckets: bucketContacts([{ band: '20m', distanceM: 808455 }])
  }).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
