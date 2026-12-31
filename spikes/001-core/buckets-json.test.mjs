import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bucketContacts, buildBucketsJson} from './grid.mjs';

test('buildBucketsJson pins the schema and embeds the rows', () => {
  const buckets = bucketContacts([{ band: '20m', distanceM: 808455 }, { band: '40m', distanceM: -1 }]);
  const r = buildBucketsJson(buckets, { bucketKm: 1000 });
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.json.schema, 'gridgain.buckets.1');
  assert.equal(r.json.rows.length, 1);
  assert.equal(r.json.skipped, 1);
  assert.ok(r.json.limitations.some(l => /arithmetic on entered values/i.test(l)));
});

test('rejects a failed buckets result without coercion', () => {
  const r = buildBucketsJson({ ok: false, reason: 'bad' }, {});
  assert.equal(r.ok, false);
  assert.match(r.reason, /bad/);
});

test('the JSON is stable under a stringify round trip', () => {
  const buckets = bucketContacts([{ band: '20m', distanceM: 808455 }]);
  const j = buildBucketsJson(buckets, {}).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
