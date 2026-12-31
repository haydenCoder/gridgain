import { gridToLatLon, distanceBearing, gridBox } from './spikes/001-core/grid.mjs';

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
