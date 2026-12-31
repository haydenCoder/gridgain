import { gridToLatLon, distanceBearing, gridBox, bucketContacts, serializeBucketsCsv, gridMatrix, serializeMatrixCsv, buildAnalysisJson, boxesForGrids, serializeBoxesCsv, greatCircleWaypoints, pathConsistency, gridSunriseSunset } from './spikes/001-core/grid.mjs';

const $ = id => document.getElementById(id);

function calculate() {
  const a = gridToLatLon($('grid-a').value.trim());
  const b = gridToLatLon($('grid-b').value.trim());
  $('error').hidden = false;
  $('results').hidden = true;
  if (!a.ok) { $('error-text').textContent = 'Grid A: ' + a.reason; return; }
  if (!b.ok) { $('error-text').textContent = 'Grid B: ' + b.reason; return; }
  $('error').hidden = true;
  $('results').hidden = false;
  $('center-a').textContent = a.lat.toFixed(6) + ', ' + a.lon.toFixed(6);
  $('center-b').textContent = b.lat.toFixed(6) + ', ' + b.lon.toFixed(6);
  const d = distanceBearing(a.lat, a.lon, b.lat, b.lon);
  if (d.ok) {
    $('dist').textContent = (d.distanceM / 1000).toFixed(3) + ' km';
    $('bearing').textContent = d.bearingDeg.toFixed(3) + ' degrees';
  } else {
    $('dist').textContent = d.reason;
    $('bearing').textContent = '-';
  }
  const box = gridBox($('grid-a').value.trim());
  if (box.ok) {
    $('box-lat').textContent = box.minLat.toFixed(6) + ' to ' + box.maxLat.toFixed(6);
    $('box-lon').textContent = box.minLon.toFixed(6) + ' to ' + box.maxLon.toFixed(6);
  }
}

$('calc').addEventListener('click', calculate);
calculate();


let bucketRows = [];

function parseContacts() {
  const lines = $('bucket-input').value.split('\n').map(s => s.trim()).filter(Boolean);
  return lines.map((line, i) => {
    const parts = line.split(',');
    const distanceKm = Number(parts[1]);
    return {
      id: parts[2] !== undefined ? parts[2].trim() : 'row' + i,
      band: parts[0] ? parts[0].trim() : undefined,
      distanceM: Number.isFinite(distanceKm) ? distanceKm * 1000 : NaN,
    };
  });
}

function renderBuckets(result) {
  const tbody = document.querySelector('#bucket-table tbody');
  tbody.textContent = '';
  for (const r of result.rows) {
    const tr = document.createElement('tr');
    for (const v of [r.band, r.bucketStartKm, r.bucketEndKm, r.count, r.maxDistanceKm.toFixed(3)]) {
      const td = document.createElement('td');
      td.textContent = String(v);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  $('bucket-table').hidden = result.rows.length === 0;
  $('bucket-count').textContent = String(result.rows.reduce((n, r) => n + r.count, 0));
  $('bucket-skipped').textContent = String(result.skipped);
  $('bucket-csv').disabled = result.rows.length === 0;
}

$('bucket-calc').addEventListener('click', () => {
  const result = bucketContacts(parseContacts());
  if (!result.ok) {
    $('bucket-panel-error') && ($('bucket-panel-error').textContent = result.reason);
    return;
  }
  bucketRows = result.rows;
  renderBuckets(result);
});

$('bucket-csv').addEventListener('click', () => {
  if (!bucketRows.length) return;
  const blob = new Blob([serializeBucketsCsv(bucketRows)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gridgain-distance-buckets.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});


let matrixCells = [];
let lastJson = null;

$('matrix-calc').addEventListener('click', () => {
  const grids = $('matrix-input').value.split('\n').map(s => s.trim()).filter(Boolean);
  const result = gridMatrix(grids);
  if (!result.ok) {
    $('error').hidden = false;
    $('error-text').textContent = result.reason;
    return;
  }
  $('error').hidden = true;
  matrixCells = result.cells;
  const tbody = document.querySelector('#matrix-table tbody');
  tbody.textContent = '';
  for (const c of result.cells) {
    const tr = document.createElement('tr');
    for (const v of [c.from, c.to, c.distanceKm.toFixed(3), c.bearingDeg.toFixed(3)]) {
      const td = document.createElement('td');
      td.textContent = String(v);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  $('matrix-table').hidden = false;
  $('matrix-csv').disabled = false;
  const analysis = buildAnalysisJson({ grids, matrix: result, buckets: bucketContacts(parseContacts()) });
  if (analysis.ok) {
    lastJson = analysis.json;
    $('export-json').disabled = false;
  }
  const wp = greatCircleWaypoints({ fromGrid: grids[0], toGrid: grids[grids.length - 1], steps: 8 });
  if (wp.ok) {
    const consistency = pathConsistency({ matrix: result, waypoints: wp, fromGrid: grids[0], toGrid: grids[grids.length - 1] });
    if (consistency.ok && !consistency.consistent) {
      $('error').hidden = false;
      $('error-text').textContent = 'Waypoint path inconsistency: ' + consistency.pathLengthKm + ' km vs ' + consistency.matrixDistanceKm + ' km.';
    }
  }
  if (wp.ok) {
    const blob = new Blob([JSON.stringify({schema: 'gridgain.waypoints.1', ...wp}, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gridgain-waypoints.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const sun = gridSunriseSunset(grids[0], new Date().toISOString().slice(0, 10));
  if (sun.ok) {
    $('sun-panel').hidden = false;
    $('sunrise').textContent = sun.sunriseMinutes === null ? '(none)' :
      String(Math.floor(sun.sunriseMinutes / 60)).padStart(2, '0') + ':' + String(sun.sunriseMinutes % 60).padStart(2, '0');
    $('sunset').textContent = sun.sunsetMinutes === null ? '(none)' :
      String(Math.floor(sun.sunsetMinutes / 60)).padStart(2, '0') + ':' + String(sun.sunsetMinutes % 60).padStart(2, '0');
    $('sun-state').textContent = sun.state;
  }
  const boxes = boxesForGrids(grids);
  if (boxes.ok) {
    const blob = new Blob([serializeBoxesCsv(boxes.boxes)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gridgain-grid-boxes.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }
});

$('matrix-csv').addEventListener('click', () => {
  if (!matrixCells.length) return;
  const blob = new Blob([serializeMatrixCsv(matrixCells)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gridgain-distance-matrix.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});


$('export-json').addEventListener('click', () => {
  if (!lastJson) return;
  const blob = new Blob([JSON.stringify(lastJson, null, 2) + '\n'], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gridgain-analysis.json';
  a.click();
  URL.revokeObjectURL(a.href);
});
