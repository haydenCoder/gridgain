import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gridMatrix, rankPairsByDistance, buildRankingJson} from './grid.mjs';

test('rankPairsByDistance sorts distinct pairs by distance with compass labels', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const r = rankPairsByDistance(matrix);
  assert.equal(r.ok, true, r.reason || '');
  // distinct pairs only (from != to), ascending distance
  assert.equal(r.pairs.length, 2);
  assert.ok(r.pairs[0].distanceKm <= r.pairs[1].distanceKm);
  assert.equal(r.pairs[0].from, 'JN58gx');
  assert.equal(r.pairs[0].to, 'IO91wm');
  assert.equal(r.pairs[0].compassPoint, 'WNW');
});

test('failed matrix propagates', () => {
  assert.equal(rankPairsByDistance({ ok: false, reason: 'bad' }).ok, false);
});

test('the JSON survives a stringify round trip via buildRankingJson', () => {
  const matrix = gridMatrix(['JN58gx', 'IO91wm']);
  const j = buildRankingJson(rankPairsByDistance(matrix)).json;
  assert.deepEqual(JSON.parse(JSON.stringify(j)), j);
});
