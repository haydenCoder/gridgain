# Gridgain

Research prototype 0.1.0. Core tests run with deterministic fixtures; the browser page is a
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
