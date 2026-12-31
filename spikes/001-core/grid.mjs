// Maidenhead grid arithmetic: encode, decode, center distance/bearing, corner boxes.
// Pure geometric reference over supplied coordinates; not a propagation or location service.

export function gridToLatLon(grid) {
  if (typeof grid !== 'string' || !/^[A-Ra-r]{2}[0-9]{2}([A-Xa-x]{2})?$/.test(grid)) {
    return { ok: false, reason: 'invalid grid (expected 4 or 6 char Maidenhead)' };
  }
  const g = grid.toUpperCase();
  let lon = (g.charCodeAt(0) - 65) * 20 - 180;
  let lat = (g.charCodeAt(1) - 65) * 10 - 90;
  lon += Number(g[2]) * 2;
  lat += Number(g[3]) * 1;
  if (g.length === 6) {
    lon += (g.charCodeAt(4) - 65) * (2 / 24);
    lat += (g.charCodeAt(5) - 65) * (1 / 24);
  }
  // center of the cell
  const cellLon = g.length === 6 ? 2 / 24 : 2;
  const cellLat = g.length === 6 ? 1 / 24 : 1;
  return { ok: true, lat: lat + cellLat / 2, lon: lon + cellLon / 2,
           swLat: lat, swLon: lon, cellLatSize: cellLat, cellLonSize: cellLon };
}

export function latLonToGrid(lat, lon, precision = 6) {
  const latOk = Number.isFinite(lat) && lat >= -90 && lat <= 90;
  const lonOk = Number.isFinite(lon) && lon >= -180 && lon <= 180;
  if (!latOk || !lonOk) return { ok: false, reason: 'invalid coordinates' };
  const lonN = lon + 180;
  const latN = lat + 90;
  const field = String.fromCharCode(65 + Math.floor(lonN / 20)) +
                String.fromCharCode(65 + Math.floor(latN / 10));
  const square = String(Math.floor((lonN % 20) / 2)) + String(Math.floor(latN % 10));
  if (precision === 4) return { ok: true, grid: field + square };
  const subsquare = String.fromCharCode(65 + Math.floor((((lonN % 2) / 2) * 24))) +
                    String.fromCharCode(65 + Math.floor(((latN % 1) * 24)));
  return { ok: true, grid: field + square + subsquare };
}

const R = 6371008.8; // mean Earth radius, metres (IUGG mean)

export function distanceBearing(lat1, lon1, lat2, lon2) {
  const valid = [lat1, lon1, lat2, lon2].every(Number.isFinite) &&
    Math.abs(lat1) <= 90 && Math.abs(lat2) <= 90 &&
    Math.abs(lon1) <= 180 && Math.abs(lon2) <= 180;
  if (!valid) return { ok: false, reason: 'invalid coordinates' };
  const rad = Math.PI / 180;
  const p1 = lat1 * rad, p2 = lat2 * rad;
  const dp = (lat2 - lat1) * rad, dl = (lon2 - lon1) * rad;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  return { ok: true, distanceM: distance, bearingDeg: bearing };
}

export function gridBox(grid) {
  const c = gridToLatLon(grid);
  if (!c.ok) return c;
  const halfLat = c.cellLatSize / 2;
  const halfLon = c.cellLonSize / 2;
  return { ok: true, lat: c.lat, lon: c.lon,
           minLat: c.lat - halfLat, maxLat: c.lat + halfLat,
           minLon: c.lon - halfLon, maxLon: c.lon + halfLon };
}
