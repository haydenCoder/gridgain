import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bucketContacts} from '../001-core/grid.mjs';

test('the committed contact fixture buckets deterministically', () => {
  const csv = readFileSync(new URL('../../samples/demo-contacts.csv', import.meta.url), 'utf8');
  const lines = csv.trimEnd().split('\n').slice(1);
  const contacts = lines.map((line, i) => {
    const [band, km, id] = line.split(',');
    return { band, id, distanceM: Number(km) * 1000 };
  });
  const r = bucketContacts(contacts);
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.rows.length, 3);
  assert.equal(r.skipped, 0);
  const b20 = r.rows.find(x => x.band === '20m');
  assert.equal(b20.count, 1);
  assert.equal(b20.maxDistanceKm, 808.455);
});
