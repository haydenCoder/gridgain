import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridToLatLon, gridMatrix, bucketContacts, buildAnalysisJson} from './grid.mjs';

test('buildAnalysisJson pins the schema and embeds matrix and bucket results', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const buckets = bucketContacts([{ band: '20m', distanceM: 808455 }]);
  const r = buildAnalysisJson({
    grids: ['JN58gx', 'IO91wm'],
    matrix,
    buckets
  });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.prototype.4');
  assert.equal(r.json.matrix.cells.length, 4);
  assert.equal(r.json.buckets.rows.length, 1);
  assert.ok(r.json.limitations.some(l => /not a propagation prediction/i.test(l)));
});

test('a failed sub-result propagates as a rejected export without coercion', () => {
  const r = buildAnalysisJson({
    grids: ['JN58gx'],
    matrix: { ok: false, reason: 'bad' },
    buckets: bucketContacts([])
  });
  assert.equal(r.ok, false);
  assert.match(r.reason, /bad/);
});

test('the JSON is stable under JSON.stringify round trip', () => {
  const r = buildAnalysisJson({
    grids: ['JN58gx', 'IO91wm'],
    matrix: gridMatrix(['JN58gx', 'IO91wm']),
    buckets: bucketContacts([{ band: '20m', distanceM: 808455 }])
  });
  const twice = JSON.parse(JSON.stringify(r.json));
  assert.deepEqual(twice, r.json);
});
