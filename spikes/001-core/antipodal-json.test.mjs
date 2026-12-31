import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, markAntipodalPairs, buildAntipodalJson} from './grid.mjs';

test('antipodal JSON pins the schema', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const marked = markAntipodalPairs(matrix);
  const r = buildAntipodalJson(marked);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.antipodal.1');
  assert.equal(r.json.antipodalCount, 0);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed annotation propagates', () => {
  assert.equal(buildAntipodalJson({ ok: false, reason: 'bad' }).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const matrix = gridMatrix(['JN58gx']);
  const j = buildAntipodalJson(markAntipodalPairs(matrix)).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
