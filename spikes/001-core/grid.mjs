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


export function bucketContacts(contacts, options = {}) {
  if (!Array.isArray(contacts)) return { ok: false, reason: 'contacts must be an array' };
  const bucket = Number.isFinite(options.bucketKm) ? Math.max(1, Math.floor(options.bucketKm)) : 1000;
  const bands = {};
  const skipped = [];
  for (const c of contacts) {
    if (!c || typeof c !== 'object' || !Number.isFinite(c.distanceM) || c.distanceM < 0 ||
        typeof c.band !== 'string' || !c.band.trim()) {
      skipped.push(c && c.id !== undefined ? String(c.id) : '(index ' + skipped.length + ')');
      continue;
    }
    const band = c.band.trim();
    const km = c.distanceM / 1000;
    const bucketIndex = Math.floor(km / bucket);
    const key = band + ':' + bucketIndex;
    if (!bands[key]) {
      bands[key] = { band, bucketStartKm: bucketIndex * bucket, bucketEndKm: (bucketIndex + 1) * bucket, count: 0, maxDistanceKm: 0 };
    }
    bands[key].count += 1;
    if (km > bands[key].maxDistanceKm) bands[key].maxDistanceKm = km;
  }
  const rows = Object.values(bands).sort((a, b) =>
    a.band.localeCompare(b.band) || a.bucketStartKm - b.bucketStartKm);
  return { ok: true, rows, skipped: skipped.length };
}

export function serializeBucketsCsv(rows) {
  const header = 'band,bucket_start_km,bucket_end_km,count,max_distance_km';
  const lines = rows.map(r => [r.band, r.bucketStartKm, r.bucketEndKm, r.count,
    r.maxDistanceKm.toFixed(3)].join(','));
  return header + '\n' + lines.join('\n') + (lines.length ? '\n' : '');
}


export function gridMatrix(grids) {
  if (!Array.isArray(grids) || grids.length === 0) {
    return { ok: false, reason: 'grids must be a non-empty array.' };
  }
  const decoded = [];
  const seen = new Map();
  let duplicatesRemoved = 0;
  for (const g of grids) {
    const d = gridToLatLon(g);
    if (!d.ok) return { ok: false, reason: 'invalid grid ' + String(g) + ': ' + d.reason };
    const key = String(g).toUpperCase();
    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.set(key, true);
    decoded.push({ text: String(g), lat: d.lat, lon: d.lon });
  }
  if (decoded.length === 0) return { ok: false, reason: 'no unique grids remain after deduplication.' };
  const cells = [];
  for (const a of decoded) {
    for (const b of decoded) {
      const d = distanceBearing(a.lat, a.lon, b.lat, b.lon);
      const distanceKm = Number((d.distanceM / 1000).toFixed(3));
      cells.push({
        from: a.text,
        to: b.text,
        distanceKm,
        distanceNm: Number((distanceKm / 1.852).toFixed(3)),
        distanceMi: Number((distanceKm / 1.609344).toFixed(3)),
        bearingDeg: Number(d.bearingDeg.toFixed(3)),
        reverseBearingDeg: Number(((d.bearingDeg + 180) % 360).toFixed(3))
      });
    }
  }
  return { ok: true, cells, grids: decoded.map(x => x.text), duplicatesRemoved };
}

export function serializeMatrixCsv(cells) {
  if (!Array.isArray(cells)) throw new TypeError('matrix cells are required.');
  const header = 'from_grid,to_grid,distance_km,bearing_deg';
  const lines = cells.map(c => [c.from, c.to, c.distanceKm.toFixed(3), c.bearingDeg.toFixed(3)].join(','));
  return header + '\n' + lines.join('\n') + (lines.length ? '\n' : '');
}


export function buildAnalysisJson({grids, matrix, buckets} = {}) {
  if (!Array.isArray(grids) || grids.length === 0) {
    return { ok: false, reason: 'grids must be a non-empty array.' };
  }
  if (!matrix?.ok) return { ok: false, reason: 'matrix result failed: ' + (matrix?.reason || 'missing') };
  if (!buckets?.ok) return { ok: false, reason: 'buckets result failed: ' + (buckets?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.prototype.4',
      grids,
      matrix: { cells: matrix.cells },
      buckets: { rows: buckets.rows, skipped: buckets.skipped },
      limitations: [
        'Deterministic geometric calculations on entered values.',
        'Mean-Earth great-circle references, not a propagation prediction or route plan.',
        'Grid centers, not station locations; no RF, location lookup or authorization claim.'
      ]
    }
  };
}


export function boxesForGrids(grids) {
  if (!Array.isArray(grids) || grids.length === 0) {
    return { ok: false, reason: 'grids must be a non-empty array.' };
  }
  const boxes = [];
  for (const g of grids) {
    const b = gridBox(g);
    if (!b.ok) return { ok: false, reason: 'invalid grid ' + String(g) + ': ' + b.reason };
    boxes.push({ grid: String(g), minLat: b.minLat, maxLat: b.maxLat, minLon: b.minLon, maxLon: b.maxLon });
  }
  return { ok: true, boxes };
}

export function serializeBoxesCsv(boxes) {
  if (!Array.isArray(boxes)) throw new TypeError('boxes are required.');
  const header = 'grid,min_lat,max_lat,min_lon,max_lon';
  const lines = boxes.map(b => [b.grid, b.minLat.toFixed(6), b.maxLat.toFixed(6),
    b.minLon.toFixed(6), b.maxLon.toFixed(6)].join(','));
  return header + '\n' + lines.join('\n') + (lines.length ? '\n' : '');
}


const EARTH_RADIUS_M = 6371008.8;
const DEG = Math.PI / 180;

export function greatCircleWaypoints({fromGrid, toGrid, steps = 8} = {}) {
  if (!Number.isInteger(steps) || steps < 1 || steps > 64) {
    return { ok: false, reason: 'steps must be an integer between 1 and 64.' };
  }
  const a = gridToLatLon(fromGrid);
  if (!a.ok) return { ok: false, reason: 'invalid fromGrid: ' + a.reason };
  const b = gridToLatLon(toGrid);
  if (!b.ok) return { ok: false, reason: 'invalid toGrid: ' + b.reason };
  const lat1 = a.lat * DEG, lon1 = a.lon * DEG;
  const lat2 = b.lat * DEG, lon2 = b.lon * DEG;
  // central angle
  const cosD = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
  const d = Math.acos(Math.min(1, Math.max(-1, cosD)));
  const waypoints = [];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    if (d < 1e-12) {
      waypoints.push({ fraction: f, lat: a.lat, lon: a.lon });
      continue;
    }
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / DEG;
    const lon = Math.atan2(y, x) / DEG;
    waypoints.push({ fraction: f, lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) });
  }
  return { ok: true, waypoints, steps,
           fromGrid: String(fromGrid), toGrid: String(toGrid),
           scope: 'great-circle interpolation between the two entered grid centers on a mean-Earth sphere; not a flight plan or propagation path' };
}


export function serializeWaypointsCsv(waypoints) {
  if (!Array.isArray(waypoints)) throw new TypeError('waypoints are required.');
  const header = 'fraction,lat_deg,lon_deg';
  const lines = waypoints.map(w => [
    w.fraction.toFixed(6), w.lat.toFixed(6), w.lon.toFixed(6)
  ].join(','));
  return header + '\n' + lines.join('\n') + (lines.length ? '\n' : '');
}


export function pathConsistency({matrix, waypoints, fromGrid, toGrid} = {}) {
  if (!matrix?.ok || !Array.isArray(matrix.cells)) {
    return { ok: false, reason: 'a matrix result is required.' };
  }
  if (!waypoints?.ok || !Array.isArray(waypoints.waypoints)) {
    return { ok: false, reason: 'a waypoints result is required.' };
  }
  const pair = matrix.cells.find(c => c.from === String(fromGrid) && c.to === String(toGrid));
  if (!pair) return { ok: false, reason: 'the matrix has no cell for ' + String(fromGrid) + ' -> ' + String(toGrid) + '.' };
  let pathM = 0;
  for (let i = 1; i < waypoints.waypoints.length; i += 1) {
    const a = waypoints.waypoints[i - 1];
    const b = waypoints.waypoints[i];
    const d = distanceBearing(a.lat, a.lon, b.lat, b.lon);
    if (!d.ok) return { ok: false, reason: 'a waypoint segment failed: ' + d.reason };
    pathM += d.distanceM;
  }
  const pathLengthKm = Number((pathM / 1000).toFixed(3));
  const consistent = Math.abs(pathLengthKm - pair.distanceKm) <= Math.max(1, pair.distanceKm * 0.02);
  return { ok: true, pathLengthKm, matrixDistanceKm: pair.distanceKm, consistent,
           scope: 'polyline length of the sampled great-circle path versus the direct matrix distance; coarse sampling under-measures slightly' };
}


export function reverseBearingDeg(bearingDeg) {
  const b = Number(bearingDeg);
  if (!Number.isFinite(b)) return NaN;
  return (b + 180) % 360;
}

export function isAntipodal(a, b) {
  if (!a || !b || !Number.isFinite(a.lat) || !Number.isFinite(a.lon) ||
      !Number.isFinite(b.lat) || !Number.isFinite(b.lon)) {
    return { ok: false, reason: 'two finite lat/lon points are required.' };
  }
  // half Earth circumference = pi * R = 20015.086 km; tolerance 0.5 km
  const d = distanceBearing(a.lat, a.lon, b.lat, b.lon);
  if (!d.ok) return { ok: false, reason: d.reason };
  const halfEarthKm = Math.PI * 6371008.8 / 1000;
  return { ok: true, antipodal: Math.abs(d.distanceM / 1000 - halfEarthKm) < 0.5,
           distanceKm: Number((d.distanceM / 1000).toFixed(3)) };
}


export function gridBoxesOverlap(gridA, gridB) {
  const a = gridBox(gridA);
  if (!a.ok) return { ok: false, reason: 'invalid grid A: ' + a.reason };
  const b = gridBox(gridB);
  if (!b.ok) return { ok: false, reason: 'invalid grid B: ' + b.reason };
  const EPS = 1e-9;
  const overlapLat = a.minLat <= b.maxLat + EPS && b.minLat <= a.maxLat + EPS;
  const overlapLon = a.minLon <= b.maxLon + EPS && b.minLon <= a.maxLon + EPS;
  const overlap = overlapLat && overlapLon;
  const touchesLat = Math.abs(a.minLat - b.maxLat) < EPS || Math.abs(b.minLat - a.maxLat) < EPS;
  const touchesLon = Math.abs(a.minLon - b.maxLon) < EPS || Math.abs(b.minLon - a.maxLon) < EPS;
  // touchOnly: the rectangles meet only at an edge or corner, with no area overlap
  const areaOverlapLat = a.minLat + EPS < b.maxLat && b.minLat + EPS < a.maxLat;
  const areaOverlapLon = a.minLon + EPS < b.maxLon && b.minLon + EPS < a.maxLon;
  const touchOnly = overlap && !(areaOverlapLat && areaOverlapLon);
  return { ok: true, overlap, touchOnly,
           scope: 'closed-rectangle overlap of the two grid cells including shared edges' };
}


const SOLAR_APPROX = 'day/night from a low-precision solar declination cosine by day of year with the 15 deg/hour UTC hour angle plus the station longitude; no refraction, equation-of-time or altitude correction';

export function solarPosition({lat, lon, utcDate, utcMinutes} = {}) {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) {
    return { ok: false, reason: 'lat must be finite within plus/minus 90.' };
  }
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) {
    return { ok: false, reason: 'lon must be finite within plus/minus 180.' };
  }
  if (typeof utcDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(utcDate)) {
    return { ok: false, reason: 'utcDate must be YYYY-MM-DD.' };
  }
  if (!Number.isInteger(utcMinutes) || utcMinutes < 0 || utcMinutes >= 1440) {
    return { ok: false, reason: 'utcMinutes must be an integer between 0 and 1439.' };
  }
  // day of year
  const [y, m, d] = utcDate.split('-').map(Number);
  const start = Date.UTC(y, 0, 1);
  const thisDate = Date.UTC(y, m - 1, d);
  const dayOfYear = Math.round((thisDate - start) / 86400000) + 1;
  // low-precision declination: -23.44 * cos(360/365 * (dayOfYear + 10))
  const declinationDeg = -23.44 * Math.cos(2 * Math.PI / 365 * (dayOfYear + 10));
  const hourFloat = utcMinutes / 60;
  const hourAngleDeg = 15 * (hourFloat - 12) + lon;
  const rad = Math.PI / 180;
  const sinAlt = Math.sin(lat * rad) * Math.sin(declinationDeg * rad) +
                 Math.cos(lat * rad) * Math.cos(declinationDeg * rad) * Math.cos(hourAngleDeg * rad);
  const elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
  const cosAz = (Math.sin(declinationDeg * rad) - Math.sin(lat * rad) * sinAlt) /
                (Math.cos(lat * rad) * Math.cos(Math.asin(Math.max(-1, Math.min(1, sinAlt)))));
  let azimuthDeg = Math.acos(Math.max(-1, Math.min(1, cosAz))) / rad;
  if (hourAngleDeg > 0) azimuthDeg = 360 - azimuthDeg;
  return { ok: true, solarElevationDeg: Number(elevationDeg.toFixed(3)),
           solarAzimuthDeg: Number(azimuthDeg.toFixed(3)),
           declinationDeg: Number(declinationDeg.toFixed(3)),
           method: SOLAR_APPROX,
           scope: 'low-precision solar elevation/azimuth reference at the entered point and minute' };
}


export function sunriseSunsetMinutes({lat, lon, utcDate} = {}) {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) {
    return { ok: false, reason: 'lat must be finite within plus/minus 90.' };
  }
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) {
    return { ok: false, reason: 'lon must be finite within plus/minus 180.' };
  }
  if (typeof utcDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(utcDate)) {
    return { ok: false, reason: 'utcDate must be YYYY-MM-DD.' };
  }
  const elevationAt = m => solarPosition({ lat, lon, utcDate, utcMinutes: m });
  const start = elevationAt(0);
  if (!start.ok) return start;
  // explicit polar states: sun never crosses the horizon
  const elevations = [];
  for (let m = 0; m < 1440; m += 30) elevations.push(elevationAt(m).solarElevationDeg);
  if (elevations.every(e => e > 0)) {
    return { ok: true, state: 'polar day', sunriseMinutes: null, sunsetMinutes: null };
  }
  if (elevations.every(e => e < 0)) {
    return { ok: true, state: 'polar night', sunriseMinutes: null, sunsetMinutes: null };
  }
  const cross = (m0, m1) => {
    // binary search the horizon crossing between m0 and m1 (sign change of elevation)
    let lo = m0, hi = m1;
    const eLo = elevationAt(lo).solarElevationDeg;
    for (let i = 0; i < 20; i += 1) {
      const mid = Math.round((lo + hi) / 2);
      const eMid = elevationAt(mid).solarElevationDeg;
      if (Math.sign(eMid) === Math.sign(eLo)) { lo = mid; }
      else { hi = mid; }
    }
    return Math.round((lo + hi) / 2);
  };
  let sunrise = null, sunset = null;
  let prev = elevationAt(0).solarElevationDeg;
  for (let m = 1; m <= 1440; m += 1) {
    const e = m === 1440 ? prev : elevationAt(m).solarElevationDeg;
    if (prev <= 0 && e > 0 && sunrise === null) sunrise = cross(m - 1, m);
    if (prev > 0 && e <= 0 && sunset === null) sunset = cross(m - 1, m);
    if (m < 1440) prev = e;
  }
  return { ok: true, state: 'normal', sunriseMinutes: sunrise, sunsetMinutes: sunset,
           scope: 'low-precision sunrise/sunset on the entered date; no refraction or equation of time' };
}


export function buildBucketsJson(buckets, {bucketKm = 1000} = {}) {
  if (!buckets?.ok) return { ok: false, reason: 'buckets result failed: ' + (buckets?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.buckets.1',
      bucketKm: Number.isFinite(bucketKm) ? bucketKm : 1000,
      rows: buckets.rows,
      skipped: buckets.skipped,
      limitations: [
        'Deterministic arithmetic on entered values.',
        'Not a propagation report, operating record or location lookup.',
        'Bands and distances come only from the entered contact rows.'
      ]
    }
  };
}


export function gridPrecisionMatches(gridA, gridB) {
  const a = gridToLatLon(gridA);
  if (!a.ok) return { ok: false, reason: 'invalid grid A: ' + a.reason };
  const b = gridToLatLon(gridB);
  if (!b.ok) return { ok: false, reason: 'invalid grid B: ' + b.reason };
  const A = String(gridA).toUpperCase();
  const B = String(gridB).toUpperCase();
  if (A === B) return { ok: true, matches: true, relationship: 'same' };
  if (A.length < B.length && B.startsWith(A)) return { ok: true, matches: true, relationship: 'contains' };
  if (B.length < A.length && A.startsWith(B)) return { ok: true, matches: true, relationship: 'contained-by' };
  return { ok: true, matches: false, relationship: 'none' };
}


export function gridCellAreaKm2(grid) {
  const b = gridBox(grid);
  if (!b.ok) return { ok: false, reason: 'invalid grid: ' + b.reason };
  const R = 6371.0088; // km
  const rad = Math.PI / 180;
  const lonRad = (b.maxLon - b.minLon) * rad;
  const sinDiff = Math.sin(b.maxLat * rad) - Math.sin(b.minLat * rad);
  const area = R * R * lonRad * sinDiff;
  return { ok: true, areaKm2: Number(area.toFixed(3)),
           scope: 'exact spherical-trapezoid area of the entered grid cell on a mean-Earth sphere' };
}


export function clusterGrids(grids) {
  if (!Array.isArray(grids) || grids.length === 0) {
    return { ok: false, reason: 'grids must be a non-empty array.' };
  }
  const clusters = new Map();
  for (const g of grids) {
    const d = gridToLatLon(g);
    if (!d.ok) return { ok: false, reason: 'invalid grid ' + String(g) + ': ' + d.reason };
    const square = String(g).toUpperCase().slice(0, 4);
    if (!clusters.has(square)) clusters.set(square, []);
    clusters.get(square).push(String(g));
  }
  const rows = Array.from(clusters.entries())
    .map(([square, members]) => ({ square, members }))
    .sort((a, b) => a.square.localeCompare(b.square));
  return { ok: true, clusters: rows,
           scope: 'grids grouped by their 4-character square prefix, case-insensitive' };
}


export function serializeClustersCsv(clusters) {
  if (!Array.isArray(clusters)) throw new TypeError('clusters are required.');
  const header = 'square,grid';
  const lines = [header];
  for (const c of clusters) {
    for (const member of c.members) {
      lines.push(c.square + ',' + member);
    }
  }
  return lines.join('\n') + '\n';
}


export function buildClustersJson(clusters) {
  if (!clusters?.ok) return { ok: false, reason: 'clusters result failed: ' + (clusters?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.clusters.1',
      clusters: clusters.clusters,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Clusters group case-insensitive 4-character square prefixes.',
        'No RF, location lookup or authorization claim.'
      ]
    }
  };
}


export function markAntipodalPairs(matrix) {
  if (!matrix?.ok || !Array.isArray(matrix.cells)) {
    return { ok: false, reason: 'a matrix result is required.' };
  }
  const cells = matrix.cells.map(c => {
    const check = isAntipodal({ lat: c.fromLat ?? null, lon: c.fromLon ?? null },
                              { lat: c.toLat ?? null, lon: c.toLon ?? null });
    // the matrix does not carry lat/lon; recompute from the grid texts
    return { ...c, antipodal: false };
  });
  // Recompute properly: decode each unique grid once
  const decoded = new Map();
  for (const c of matrix.cells) {
    for (const g of [c.from, c.to]) {
      if (!decoded.has(g)) {
        const d = gridToLatLon(g);
        decoded.set(g, d.ok ? { lat: d.lat, lon: d.lon } : null);
      }
    }
  }
  let antipodalCount = 0;
  for (const c of cells) {
    const a = decoded.get(c.from);
    const b = decoded.get(c.to);
    if (!a || !b) continue;
    const check = isAntipodal(a, b);
    c.antipodal = check.ok ? check.antipodal : false;
    if (c.antipodal) antipodalCount += 1;
  }
  return { ok: true, cells, antipodalCount,
           scope: 'antipodal annotation on matrix cells within 0.5 km of the half-Earth circumference' };
}


const COMPASS_16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export function compassPoint(bearingDeg) {
  if (bearingDeg === null || bearingDeg === undefined || typeof bearingDeg === 'boolean') {
    return '(invalid)';
  }
  const b = Number(bearingDeg);
  if (!Number.isFinite(b)) return '(invalid)';
  const normalized = ((b % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return COMPASS_16[index];
}


export function kmToNauticalMiles(km) {
  const v = Number(km);
  if (!Number.isFinite(v)) return null;
  return v / 1.852;
}


export function bucketMatrixConsistency({matrix, buckets} = {}) {
  if (!matrix?.ok || !Array.isArray(matrix.cells)) {
    return { ok: false, reason: 'a matrix result is required.' };
  }
  if (!buckets?.ok || !Array.isArray(buckets.rows)) {
    return { ok: false, reason: 'a buckets result is required.' };
  }
  const maxMatrixKm = Math.max(...matrix.cells.map(c => c.distanceKm));
  const details = [];
  for (const row of buckets.rows) {
    if (row.maxDistanceKm > maxMatrixKm + 1e-9) {
      details.push('bucket ' + row.band + ' max ' + row.maxDistanceKm.toFixed(3) +
        ' km exceeds the matrix maximum ' + maxMatrixKm.toFixed(3) + ' km');
    }
  }
  return { ok: true, violations: details.length, consistent: details.length === 0, details,
           scope: 'bucket max distances versus the matrix maximum on the entered grids' };
}


export function buildAntipodalJson(marked) {
  if (!marked?.ok) return { ok: false, reason: 'annotation failed: ' + (marked?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.antipodal.1',
      antipodalCount: marked.antipodalCount,
      cells: marked.cells,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Antipodal means within 0.5 km of the half-Earth circumference on a mean-Earth sphere.',
        'No RF, location lookup or authorization claim.'
      ]
    }
  };
}


export function gridResolutionLabel(grid) {
  const d = gridToLatLon(grid);
  if (!d.ok) return { ok: false, reason: 'invalid grid: ' + d.reason };
  const len = String(grid).trim().length;
  const label = len === 4 ? 'field+square' : len === 6 ? 'field+square+subsquare' : 'extended (8 char)';
  return { ok: true, label, charLength: len,
           scope: 'resolution label from the validated grid string length' };
}


export function buildFullAnalysisJson({grids, marked, buckets} = {}) {
  if (!Array.isArray(grids) || grids.length === 0) {
    return { ok: false, reason: 'grids must be a non-empty array.' };
  }
  if (!marked?.ok) return { ok: false, reason: 'marked matrix failed: ' + (marked?.reason || 'missing') };
  if (!buckets?.ok) return { ok: false, reason: 'buckets failed: ' + (buckets?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.full.2',
      grids,
      matrix: { cells: marked.cells },
      buckets: { rows: buckets.rows, skipped: buckets.skipped },
      antipodalCount: marked.antipodalCount,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Mean-Earth great-circle references, not a propagation prediction or route plan.',
        'Grid centers, not station locations; no RF, location lookup or authorization claim.'
      ]
    }
  };
}


export function gridSunriseSunset(grid, utcDate) {
  const c = gridToLatLon(grid);
  if (!c.ok) return { ok: false, reason: 'invalid grid: ' + c.reason };
  return sunriseSunsetMinutes({ lat: c.lat, lon: c.lon, utcDate });
}


export function serializeAzimuthCsv(cells) {
  if (!Array.isArray(cells)) throw new TypeError('matrix cells are required.');
  const header = 'from_grid,to_grid,bearing_deg,compass_point';
  const lines = cells.map(c => [c.from, c.to, c.bearingDeg.toFixed(3), compassPoint(c.bearingDeg)].join(','));
  return header + '\n' + lines.join('\n') + (lines.length ? '\n' : '');
}


export function gridSolarElevation(grid, utcDate, utcMinutes) {
  const c = gridToLatLon(grid);
  if (!c.ok) return { ok: false, reason: 'invalid grid: ' + c.reason };
  return solarPosition({ lat: c.lat, lon: c.lon, utcDate, utcMinutes });
}


export function dayLengthMinutes(result) {
  const { sunriseMinutes, sunsetMinutes, state } = result || {};
  if (!state || typeof state !== 'string') {
    return { ok: false, reason: 'a sunrise/sunset result state is required.' };
  }
  if (state !== 'normal') {
    return { ok: true, dayLengthMinutes: null, state,
             scope: 'polar states have no bounded day length' };
  }
  if (!Number.isInteger(sunriseMinutes) || !Number.isInteger(sunsetMinutes) ||
      sunsetMinutes <= sunriseMinutes) {
    return { ok: false, reason: 'a normal state needs integer sunrise/sunset minutes with sunset after sunrise.' };
  }
  return { ok: true, dayLengthMinutes: sunsetMinutes - sunriseMinutes,
           scope: 'day length as the sunset-minus-sunrise minute difference' };
}

export function gridDayLength(grid, utcDate) {
  const sun = gridSunriseSunset(grid, utcDate);
  if (!sun.ok) return sun;
  return dayLengthMinutes(sun);
}


export function clusterNoonElevations(clusters, utcDate) {
  if (!clusters?.ok || !Array.isArray(clusters.clusters)) {
    return { ok: false, reason: 'a clusters result is required.' };
  }
  if (typeof utcDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(utcDate)) {
    return { ok: false, reason: 'utcDate must be YYYY-MM-DD.' };
  }
  const rows = [];
  for (const c of clusters.clusters) {
    const first = c.members[0];
    const e = gridSolarElevation(first, utcDate, 720);
    if (!e.ok) return { ok: false, reason: 'elevation for ' + first + ' failed: ' + e.reason };
    rows.push({ square: c.square, grid: first, elevationDeg: e.solarElevationDeg });
  }
  return { ok: true, rows, utcDate,
           scope: 'noon-UTC solar elevation of the first member grid of each cluster' };
}


export function gridMidpoint(gridA, gridB) {
  const a = gridToLatLon(gridA);
  if (!a.ok) return { ok: false, reason: 'invalid grid A: ' + a.reason };
  const b = gridToLatLon(gridB);
  if (!b.ok) return { ok: false, reason: 'invalid grid B: ' + b.reason };
  const lat1 = a.lat * Math.PI / 180, lon1 = a.lon * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180, lon2 = b.lon * Math.PI / 180;
  const bx = Math.cos(lat2) * Math.cos(lon2 - lon1);
  const by = Math.cos(lat2) * Math.sin(lon2 - lon1);
  const lat = Math.atan2(Math.sin(lat1) + Math.sin(lat2),
    Math.sqrt((Math.cos(lat1) + bx) ** 2 + by * by)) * 180 / Math.PI;
  const lon = (lon1 + Math.atan2(by, Math.cos(lat1) + bx)) * 180 / Math.PI;
  return { ok: true, lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)),
           scope: 'great-circle midpoint between the two entered grid centers on a mean-Earth sphere' };
}


export function buildMidpointJson(midpoint, {fromGrid = null, toGrid = null} = {}) {
  if (!midpoint?.ok) return { ok: false, reason: 'midpoint failed: ' + (midpoint?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.midpoint.1',
      fromGrid: fromGrid,
      toGrid: toGrid,
      lat: midpoint.lat,
      lon: midpoint.lon,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Great-circle midpoint between grid centers on a mean-Earth sphere.',
        'Not a location lookup, an operating authorization or an RF claim.'
      ]
    }
  };
}


export function buildWaypointsJson(waypoints, {fromGrid = null, toGrid = null, steps = null} = {}) {
  if (!waypoints?.ok) return { ok: false, reason: 'waypoints failed: ' + (waypoints?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.waypoints.2',
      fromGrid,
      toGrid,
      steps: steps,
      waypoints: waypoints.waypoints,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Great-circle interpolation between grid centers on a mean-Earth sphere.',
        'Not a flight plan, a propagation path or an RF claim.'
      ]
    }
  };
}


export function kmToStatuteMiles(km) {
  const v = Number(km);
  if (!Number.isFinite(v)) return null;
  return v / 1.609344;
}


export function buildBoxesJson(boxes) {
  if (!boxes?.ok) return { ok: false, reason: 'boxes failed: ' + (boxes?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.boxes.1',
      boxes: boxes.boxes,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Closed lat/lon cell bounds around the grid centers.',
        'Not a location lookup, an operating authorization or an RF claim.'
      ]
    }
  };
}


export function buildAzimuthJson(cells) {
  if (!Array.isArray(cells)) return { ok: false, reason: 'matrix cells are required.' };
  return {
    ok: true,
    json: {
      schema: 'gridgain.azimuth.1',
      cells: cells.map(c => ({ ...c, compassPoint: compassPoint(c.bearingDeg) })),
      limitations: [
        'Deterministic geometric references on entered values.',
        '16-point compass labels from the computed bearings.',
        'Not a propagation path, a flight plan or an RF claim.'
      ]
    }
  };
}


export function buildClusterNoonJson(noon) {
  if (!noon?.ok) return { ok: false, reason: 'noon elevations failed: ' + (noon?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.cluster-noon.1',
      utcDate: noon.utcDate,
      rows: noon.rows,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Low-precision solar elevation of each cluster first member at noon UTC.',
        'No RF, location lookup or authorization claim.'
      ]
    }
  };
}


export function rankPairsByDistance(matrix) {
  if (!matrix?.ok || !Array.isArray(matrix.cells)) {
    return { ok: false, reason: 'a matrix result is required.' };
  }
  const pairs = matrix.cells
    .filter(c => c.from !== c.to)
    .map(c => ({ ...c, compassPoint: compassPoint(c.bearingDeg) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  return { ok: true, pairs, scope: 'distinct grid pairs ranked by ascending distance with compass labels' };
}

export function buildRankingJson(ranking) {
  if (!ranking?.ok) return { ok: false, reason: 'ranking failed: ' + (ranking?.reason || 'missing') };
  return {
    ok: true,
    json: {
      schema: 'gridgain.ranking.1',
      pairs: ranking.pairs,
      limitations: [
        'Deterministic geometric references on entered values.',
        'Distinct ordered pairs ranked by ascending great-circle distance.',
        'Not a propagation path, a flight plan or an RF claim.'
      ]
    }
  };
}
