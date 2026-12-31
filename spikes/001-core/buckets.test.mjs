import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bucketContacts, serializeBucketsCsv} from './grid.mjs';

const fixtures = [
  { id: 'q1', band: '20m', distanceM: 808455 },
  { id: 'q2', band: '20m', distanceM: 410000 },
  { id: 'q3', band: '40m', distanceM: 1200000 },
  { id: 'q4', band: '2m', distanceM: 45000 },
];

test('buckets rows by band and default 1000 km bucket', () => {
  const r = bucketContacts(fixtures);
  assert.equal(r.ok, true);
  assert.equal(r.skipped, 0);
  // 808km->bucket0(20m), 410km->bucket0(20m), 1200km->bucket1(40m), 45km->bucket0(2m)
  assert.equal(r.rows.length, 3);
  const b20 = r.rows.find(x => x.band === '20m');
  assert.equal(b20.count, 2);
  assert.equal(b20.maxDistanceKm, 808.455);
  assert.equal(b20.bucketStartKm, 0);
  const b40 = r.rows.find(x => x.band === '40m');
  assert.equal(b40.bucketStartKm, 1000);
  assert.equal(b40.count, 1);
});

test('custom bucket size is honoured and bounded to >= 1 km', () => {
  const r = bucketContacts(fixtures, { bucketKm: 100 });
  assert.equal(r.ok, true);
  const b2 = r.rows.find(x => x.band === '2m');
  assert.equal(b2.bucketStartKm, 0);
  assert.equal(b2.bucketEndKm, 100);
  const b40 = r.rows.find(x => x.band === '40m');
  assert.equal(b40.bucketStartKm, 1200);
});

test('invalid contacts are skipped and counted, never coerced', () => {
  const r = bucketContacts([
    ...fixtures,
    { id: 'bad', band: '20m', distanceM: -5 },
    { id: 'bad2', distanceM: 1000 },
    null,
    { id: 'ok', band: '23cm', distanceM: 0 },
  ]);
  assert.equal(r.ok, true);
  assert.equal(r.skipped, 3);
  const b23 = r.rows.find(x => x.band === '23cm');
  assert.equal(b23.count, 1);
  assert.equal(b23.maxDistanceKm, 0);
});

test('CSV serialization: header + deterministic rows, empty input gives header only', () => {
  const r = bucketContacts(fixtures);
  const csv = serializeBucketsCsv(r.rows);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], 'band,bucket_start_km,bucket_end_km,count,max_distance_km');
  assert.equal(lines.length, 4);
  assert.ok(csv.endsWith('\n'));
  const empty = serializeBucketsCsv([]);
  assert.equal(empty.trimEnd().split('\n').length, 1);
});

test('non-array input rejected', () => {
  assert.equal(bucketContacts('nope').ok, false);
  assert.equal(bucketContacts(null).ok, false);
});
