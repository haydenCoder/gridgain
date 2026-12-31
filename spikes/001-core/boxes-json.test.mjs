import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boxesForGrids, buildBoxesJson} from './grid.mjs';

test('boxes JSON pins the schema', () => {
  const boxes = boxesForGrids(['JN58gx', 'IO91wm']);
  const r = buildBoxesJson(boxes);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.boxes.1');
  assert.equal(r.json.boxes.length, 2);
  assert.ok(r.json.limitations.some(l => /geometric references/i.test(l)));
});

test('failed boxes propagate', () => {
  assert.equal(buildBoxesJson({ ok: false, reason: 'bad' }).ok, false);
});

test('the JSON survives a stringify round trip', () => {
  const j = buildBoxesJson(boxesForGrids(['JN58gx'])).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
