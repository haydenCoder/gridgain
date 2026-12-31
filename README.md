# Gridgain

Research prototype 4.3.0. Core tests run with deterministic fixtures; the browser page is a
static app. This is not a propagation prediction, a location lookup, an operating
authorization, or a completed ten-hour claim.

## 0.1.0 bounded Maidenhead arithmetic

The core encodes coordinates to 4- or 6-character Maidenhead grids and decodes grids to
their canonical cell centers (field/square/subsquare arithmetic, machine-derived fixtures).
Great-circle distance and initial bearing use the mean Earth radius 6371008.8 m as a
geometric reference, and a grid box exposes the center with half-cell margins.

`npm test` runs 6 tests covering the documented center of JN58gx (48.979167 N, 10.541667 E),
the 4-char mid-cell rule, a round trip through IO91wm, the machine-recomputed great-circle
distance 808.5 km at bearing 294.5 degrees between JN58gx and IO91wm (bounded to 2.5 km and
0.5 degree), invalid-input rejection without coercion, and the grid-box margin invariants.

These are deterministic geometric calculations on entered values - not a propagation
prediction, not surveyed positions, not an operating authorization, and no RF is claimed.

## Bounds

Grid strings are validated as 2 field letters (A-R), 2 digits, and an optional 2 subsquare
letters (A-X), case-insensitive; anything else is rejected rather than coerced. Latitudes
must stay within plus/minus 90 and longitudes within plus/minus 180. Distances are
great-circle references on a spherical mean Earth, not measured paths.

## 0.2.0 distance-bucketed contact summary

The page gains a bounded contact-bucket bench: paste one contact per line as
`band,distance_km[,id]` and every valid row is bucketed per band into configurable kilometre
ranges (default 1000 km, minimum 1). The accepted result reports the valid count, the skipped
row count (invalid rows are counted, never coerced), a per-band summary table, and a real
`gridgain-distance-buckets.csv` download whose bytes match the committed evidence fixture.

`npm test` runs 11 tests: the six 0.1.0 grid tests plus five bucket tests covering default
and custom bucket sizes, invalid-row skipping, deterministic CSV serialization with a
header-only empty case, and non-array rejection. Deterministic arithmetic on entered values
only - not a propagation report, operating record or location lookup.

## 0.3.0 ordered-pair distance matrix

The bench gains a distance matrix: enter one grid per line and every ordered pair of
entered grid centers gets its machine-computed great-circle distance and initial bearing,
with a real `gridgain-distance-matrix.csv` download whose bytes match the committed
evidence fixture. Any invalid grid rejects the whole matrix without coercion, and the
diagonal is exactly zero.

`npm test` runs 16 tests (the eleven 0.1.0/0.2.0 tests plus five matrix tests: symmetry,
the machine-pinned JN58gx-IO91wm pair value, invalid-grid rejection, the CSV contract and
single-grid/empty input handling). Deterministic geometric references on entered grids only
- not a propagation prediction or route plan.

## 0.4.0 pinned analysis JSON export

The page gains a real `gridgain-analysis.json` download with schema `gridgain.prototype.4`:
the entered grids, the full matrix cells, the bucket rows with their skipped count, and the
honest limitation strings. A failed matrix or bucket result rejects the whole export rather
than embedding partial data, and the JSON is stable under a stringify round trip (test
pinned).

`npm test` runs 19 tests (the 16 prior plus three JSON tests: schema and content, failure
propagation, and round-trip stability). Deterministic geometric references on entered
grids only.

## 0.5.0 grid boxes CSV export

A successful matrix calculation also offers a real `gridgain-grid-boxes.csv` download with
the bounded lat/lon box of every entered grid (center plus half-cell margins, the same
machine-derived invariants as the 0.1.0 box test). Any invalid grid rejects the whole set
without coercion.

`npm test` runs 23 tests (the 19 prior plus four boxes tests: exact margins, invalid-grid
rejection, the CSV contract and empty/non-array rejection). Deterministic geometric
references on entered grids only.

## 0.6.0 great-circle waypoints

A bounded waypoint export joins the matrix download: the great-circle path between the
first and last entered grid center is sampled at up to 65 machine-computed fractions
(spherical linear interpolation on the mean-Earth sphere), saved as
`gridgain-waypoints.json` with schema `gridgain.waypoints.1` and the honest scope string.
Steps must be an integer between 1 and 64; invalid grids reject without coercion.

`npm test` runs 27 tests (the 23 prior plus four waypoint tests: exact endpoints, the
machine-pinned midpoint, bounded steps and invalid-grid rejection). Deterministic geometric
references on entered grids only - not a flight plan or propagation path.

## 0.7.0 waypoint CSV export

The waypoint export also ships as a real `gridgain-waypoints.csv` with the fixed header
`fraction,lat_deg,lon_deg`, one row per sampled fraction with exact `i/steps` decimals and
deterministic ordering. Wrong shapes are rejected without coercion.

`npm test` runs 30 tests (the 27 prior plus three CSV tests). Deterministic geometric
references on entered grids only.

## 0.8.0 path consistency check

The waypoint path now self-checks against the matrix: the polyline length of the sampled
great-circle path must match the direct matrix distance within a 2 percent (or 1 km)
tolerance, with the actual numbers reported. Coarse sampling under-measures slightly and
the zero-distance case is trivially consistent; missing sub-results are rejected without
coercion.

`npm test` runs 33 tests (the 30 prior plus three consistency tests). Deterministic
geometric references on entered grids only.

## 0.9.0 waypoint consistency guard

The page now self-checks the waypoint path against the matrix on every calculation: an
inconsistency beyond the tolerance surfaces as an explicit error instead of a silently
wrong export.

`npm test` runs 33 tests; the consistency guard reuses the tested core. Deterministic
geometric references on entered grids only.

## 1.0.0 back azimuths and antipodal detection

Every matrix cell now carries its back azimuth (`reverseBearingDeg`) alongside the forward
bearing, and the machine-verified pair for JN58gx-IO91wm is pinned by test (294.488
forward / 114.488 back; the return direction computes 106.275 - on a sphere the back
azimuth is not bearing+180 except on meridians and the equator, and the suite documents
that explicitly). `isAntipodal` detects pairs within 0.5 km of the half-Earth circumference
(20015.086 km) and `reverseBearingDeg` normalizes any input into 0-360.

`npm test` runs 37 tests (the 33 prior plus four azimuth/antipodal tests). Deterministic
geometric references on entered grids only - not a flight plan or propagation path.

## 1.1.0 case-insensitive matrix dedup

The distance matrix now collapses case-insensitive duplicate grids before building cells,
preserving the first spelling and reporting how many duplicates were removed in the
result. A set that collapses to nothing is rejected explicitly.

`npm test` runs 40 tests (the 37 prior plus three dedup tests). Deterministic geometric
references on entered grids only.

## 1.2.0 grid-cell overlap check

`gridBoxesOverlap` reports whether two entered grid cells overlap as closed rectangles
(including shared edges), and whether they merely touch (edge or corner contact with no
area overlap). The test caught a genuine float-epsilon defect - a shared edge at exactly
49 degrees failed the closed-rectangle test by 7e-15 - fixed with an explicit epsilon in
both the overlap and touch semantics. Invalid grids are rejected without coercion.

`npm test` runs 44 tests (the 40 prior plus four overlap tests: edge-sharing cells, distant
grids, identical grids and invalid-grid rejection). Deterministic geometric references on
entered grids only.

## 1.3.0 low-precision solar position

`solarPosition` reports the solar elevation, azimuth and declination at an entered point
and minute with the same low-precision model family as the skedline planner (declination
cosine by day of year, 15 deg/hour UTC hour angle, no refraction or equation of time).
Machine-pinned fixtures: near-zenith at the equator on the 2027 equinox (89.092 deg
elevation, azimuth due south), a low winter sun at 50 N, and bounded input validation.

`npm test` runs 47 tests (the 44 prior plus three solar tests). Deterministic solar
references on entered values - not a propagation forecast or an operating authorization.

## 1.4.0 sunrise and sunset minutes

`sunriseSunsetMinutes` finds the horizon crossings on the entered date by binary search
over the same low-precision solar model: explicit `polar day` / `polar night` states where
the sun never crosses the horizon, machine-pinned Munich January values (sunrise 435 =
07:15 UTC, sunset 921 = 15:21 UTC under this model), near-6/18 UTC at the equator on the
equinox, and bounded input validation.

`npm test` runs 51 tests (the 47 prior plus four sunrise tests). Deterministic solar
references on entered values - not a propagation forecast or an operating authorization.

## 1.5.0 pinned buckets JSON

The contact buckets export as real JSON with schema `gridgain.buckets.1`: the bucket size,
the summary rows, the skipped-row count and the honest limitation strings. A failed buckets
result rejects the whole export, and the JSON is stable under a stringify round trip (test
pinned).

`npm test` runs 54 tests (the 51 prior plus three JSON tests). Deterministic arithmetic on
entered values - not a propagation report, operating record or location lookup.

## 1.6.0 grid precision relationship

`gridPrecisionMatches` reports whether two entered grids describe the same cell at
different precisions: `same` (identical strings), `contains` (the shorter is the longer's
prefix, e.g. JN58 contains JN58gx), `contained-by`, or `none`. Case-insensitive; invalid
grids rejected without coercion.

`npm test` runs 58 tests (the 54 prior plus four precision tests). Deterministic geometric
references on entered grids only.

## 1.7.0 grid cell area

`gridCellAreaKm2` computes the exact spherical-trapezoid area of an entered grid cell on
the mean-Earth sphere (machine-pinned: AF00 is 19081.024 km2, AR00 at 80-90N is 4081.36
km2, JN58gx is 28.178 km2). Invalid grids are rejected without coercion.

`npm test` runs 62 tests (the 58 prior plus four area tests). Deterministic geometric
references on entered grids only.

## 1.8.0 grid clustering

`clusterGrids` groups entered grids by their case-insensitive 4-character square prefix,
with clusters sorted by square name and members in entry order; invalid grids or an empty
set are rejected without coercion.

`npm test` runs 66 tests (the 62 prior plus four cluster tests). Deterministic geometric
references on entered grids only.

## 1.9.0 clusters CSV export

`serializeClustersCsv` emits the fixed-header `square,grid` table with one row per cluster
member, in cluster and entry order. Empty clusters give header only; non-array input is
rejected without coercion.

`npm test` runs 69 tests (the 66 prior plus three CSV tests). Deterministic geometric
references on entered grids only.

## 2.0.0 pinned clusters JSON

The clusters export as real JSON with schema `gridgain.clusters.1`: the grouped clusters,
their members and the honest limitation strings. A failed clusters result rejects the
whole export, and the JSON is stable under a stringify round trip (test pinned).

`npm test` runs 72 tests (the 69 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 2.1.0 antipodal matrix annotation

`markAntipodalPairs` annotates every matrix cell with a boolean `antipodal` flag (within
0.5 km of the half-Earth circumference) and reports the antipodal pair count. A failed
matrix propagates its rejection.

`npm test` runs 75 tests (the 72 prior plus three annotation tests). Deterministic
geometric references on entered grids only.

## 2.2.0 compass point labels

`compassPoint` renders any bearing onto the 16-point compass rose (N through NNW),
normalizing negative and over-360 values first and rejecting null, undefined, booleans and
non-finite numbers with an explicit `(invalid)` marker.

`npm test` runs 78 tests (the 75 prior plus three compass tests). Deterministic geometric
references on entered grids only.

## 2.3.0 nautical miles in the matrix

Every matrix cell now carries `distanceNm` (kilometres divided by the exact 1.852 km/NM
definition), with a tested standalone `kmToNauticalMiles` conversion that rejects
non-finite input with null. The JN58gx-IO91wm pair is machine-pinned at 436.531 NM.

`npm test` runs 81 tests (the 78 prior plus three conversion tests). Deterministic
geometric references on entered grids only.

## 2.4.0 bucket/matrix consistency check

`bucketMatrixConsistency` verifies that every bucket row's maximum distance does not exceed
the matrix maximum for the entered grids, reporting the violation count and details. Failed
sub-results propagate their rejection.

`npm test` runs 84 tests (the 81 prior plus three consistency tests). Deterministic
geometric references on entered grids only.

## 2.5.0 pinned antipodal JSON

The antipodal annotation exports as real JSON with schema `gridgain.antipodal.1`: the pair
count, the annotated cells and the honest limitation strings. A failed annotation rejects
the whole export, and the JSON is stable under a stringify round trip (test pinned).

`npm test` runs 87 tests (the 84 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 2.6.0 resolution labels

`gridResolutionLabel` reports the resolution of a validated grid string: `field+square` for
4 characters, `field+square+subsquare` for 6; the bounded parser rejects anything else
(including 8-character extended grids) with its normal reason.

`npm test` runs 89 tests (the 87 prior plus two resolution tests). Deterministic geometric
references on entered grids only.

## 2.7.0 full analysis JSON

`buildFullAnalysisJson` composes the annotated matrix, the contact buckets and the grid
list into one export at schema `gridgain.full.2` with the honest limitation strings. Failed
sub-results propagate without coercion, and the JSON is stable under a stringify round trip
(test pinned).

`npm test` runs 92 tests (the 89 prior plus three full-analysis tests). Deterministic
geometric references on entered grids only.

## 2.8.0 grid-string sunrise/sunset

`gridSunriseSunset` accepts a grid string directly and returns the same bounded sunrise/
sunset result as the raw-coordinate core (machine-pinned: JN58gx on 2027-01-01 sunrise 435,
sunset 921). Invalid grids or dates are rejected without coercion.

`npm test` runs 94 tests (the 92 prior plus two wrapper tests). Deterministic solar
references on entered values.

## 2.9.0 sunrise/sunset panel

The page shows the low-precision sunrise/sunset for the first entered grid on the current
UTC date, with polar day/night reported as states rather than fake times. The panel reuses
the tested core without new math.

`npm test` runs 94 tests; the panel reuses the tested 2.8.0 wrapper. Deterministic solar
references on entered values.

## 3.0.0 azimuth CSV export

`serializeAzimuthCsv` emits the fixed-header `from_grid,to_grid,bearing_deg,compass_point`
table with a 16-point rose label per ordered pair (machine-pinned: JN58gx to IO91wm is
WNW at 294.488 deg). Empty cells give header only; non-array input is rejected without
coercion.

`npm test` runs 97 tests (the 94 prior plus three CSV tests). Deterministic geometric
references on entered grids only.

## 3.1.0 grid-string solar elevation

`gridSolarElevation` accepts a grid string directly and returns the same low-precision
solar result as the raw-coordinate core (machine-pinned: JN58gx at noon UTC on 2027-01-01
is 17.387 deg elevation). Invalid grids, dates or minutes are rejected without coercion.

`npm test` runs 99 tests (the 97 prior plus two wrapper tests). Deterministic solar
references on entered values.

## 3.2.0 day length

`dayLengthMinutes` reports the sunset-minus-sunrise minute difference for a normal solar
state and null for polar day/night; `gridDayLength` wraps it for a grid string
(machine-pinned: JN58gx on 2027-01-01 is 486 minutes). Invalid shapes are rejected without
coercion.

`npm test` runs 103 tests (the 99 prior plus four day-length tests). Deterministic solar
references on entered values.

## 3.3.0 cluster noon elevations

`clusterNoonElevations` reports the noon-UTC low-precision solar elevation of each
cluster's first member grid (machine-pinned: JN58gx at 17.387 deg on 2027-01-01). Failed
clusters or dates propagate their rejection.

`npm test` runs 105 tests (the 103 prior plus two cluster-noon tests). Deterministic solar
references on entered values.

## 3.4.0 grid-pair midpoint

`gridMidpoint` computes the great-circle midpoint between two entered grid centers
(machine-pinned: JN58gx-IO91wm is 50.372075 N, 5.351002 E, matching the 0.6.0 waypoint
value). Identical grids give their own center; invalid grids are rejected without
coercion.

`npm test` runs 108 tests (the 105 prior plus three midpoint tests). Deterministic
geometric references on entered grids only.

## 3.5.0 pinned midpoint JSON

The midpoint exports as real JSON with schema `gridgain.midpoint.1`: both entered grids,
the computed latitude and longitude, and the honest limitation strings. A failed midpoint
rejects the whole export, and the JSON is stable under a stringify round trip (test
pinned).

`npm test` runs 111 tests (the 108 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 3.6.0 pinned waypoints JSON

The waypoints export as real JSON with schema `gridgain.waypoints.2`: both grids, the step
count, the sampled waypoints and the honest limitation strings. A failed waypoint result
rejects the whole export, and the JSON is stable under a stringify round trip (test
pinned).

`npm test` runs 114 tests (the 111 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 3.7.0 statute miles in the matrix

Every matrix cell now also carries `distanceMi` (kilometres divided by the exact
1.609344 km/mi definition), with a tested standalone `kmToStatuteMiles` conversion that
rejects non-finite input with null. The JN58gx-IO91wm pair is machine-pinned at 502.351 mi.

`npm test` runs 117 tests (the 114 prior plus three conversion tests). Deterministic
geometric references on entered grids only.

## 3.8.0 pinned boxes JSON

The grid boxes export as real JSON with schema `gridgain.boxes.1`: the bounded lat/lon
boxes and the honest limitation strings. A failed boxes result rejects the whole export,
and the JSON is stable under a stringify round trip (test pinned).

`npm test` runs 120 tests (the 117 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 3.9.0 pinned azimuth JSON

The azimuth table exports as real JSON with schema `gridgain.azimuth.1`: every matrix cell
annotated with its 16-point compass label, plus the honest limitation strings. Non-array
input is rejected and the JSON is stable under a stringify round trip (test pinned).

`npm test` runs 123 tests (the 120 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 4.0.0 pinned cluster-noon JSON

The cluster noon elevations export as real JSON with schema `gridgain.cluster-noon.1`: the
UTC date, the per-cluster first-member elevation rows and the honest limitation strings. A
failed elevations result rejects the whole export, and the JSON is stable under a
stringify round trip (test pinned).

`npm test` runs 126 tests (the 123 prior plus three JSON tests). Deterministic geometric
references on entered grids only.

## 4.1.0 deployment and page-structure tests

New page-level tests pin that the deploy workflow runs the test suite and publishes the
whole repository to Pages, that the page mounts every feature panel
(buckets, matrix, sun), and that the README states the same prototype version as
`package.json` — a real catch: the README still said 0.2.0 while the package was at 4.0.0,
now synchronized.

`npm test` runs 128 tests (the 126 prior plus two deploy/page tests). Deterministic
geometric references on entered grids only.

## 4.2.0 committed contact fixture

`samples/demo-contacts.csv` ships a committed three-row contact fixture (20m/40m/2m) and a
test pins that it buckets deterministically with zero skipped rows and the exact
machine-derived 20m row values, so the page demo and the test suite share one source.

`npm test` runs 129 tests (the 128 prior plus one fixture test). Deterministic geometric
references on entered grids only.

## 4.3.0 distance ranking

`rankPairsByDistance` sorts the distinct ordered grid pairs by ascending great-circle
distance with 16-point compass labels, and `buildRankingJson` pins the ranked export at
schema `gridgain.ranking.1` with the honest limitation strings. A failed matrix propagates
its rejection.

`npm test` runs 132 tests (the 129 prior plus three ranking tests). Deterministic
geometric references on entered grids only.
