# Closure-Aware Routing API

This guide documents the backend closure-aware routing endpoint,
`POST /api/v1/routing/closure-aware`, which computes a route that detours around
currently-active road closures.

## Overview

The endpoint computes a [Valhalla](https://valhalla.github.io/valhalla/) route
between two points while avoiding road closures that are **currently active** and
**relevant to the requested transportation mode**.

It provides server-side closure avoidance: it sits in front of Valhalla, fetches
active closures from the database, turns them into avoidance polygons, and passes
them to Valhalla as `exclude_polygons` — so the returned route routes around them.

The frontend routing page (`frontend/app/closure-aware-routing/page.tsx`) calls
this endpoint for its closure-aware route. It only falls back to calling Valhalla
directly — excluding closures client-side via `exclude_locations` — when this
endpoint returns `400`/`404`.

Authentication is **optional**: anonymous callers get routing just like
authenticated ones.

## Request format

`POST /api/v1/routing/closure-aware` with a JSON body:

| Field   | Type            | Required | Description |
| ------- | --------------- | -------- | ----------- |
| `start` | GeoJSON `Point` | yes      | Origin, `[lon, lat]` (WGS84). |
| `end`   | GeoJSON `Point` | yes      | Destination, `[lon, lat]` (WGS84). |
| `mode`  | string          | no       | `auto` \| `bicycle` \| `pedestrian`. Defaults to `auto`. Maps to the Valhalla costing model. |
| `at`    | ISO 8601 time   | no       | Time to route at: closures active at this time are avoided. Defaults to now. A time without an offset is treated as UTC. Use it to test a planned or future closure. |

> **Coordinate order:** GeoJSON is **longitude-first** (`[lon, lat]`). The
> endpoint swaps these into Valhalla's `{lat, lon}` location format internally.

## Example

Route across central Zurich by car:

```bash
curl -X POST http://localhost:8000/api/v1/routing/closure-aware \
  -H "Content-Type: application/json" \
  -d '{
    "start": {"type": "Point", "coordinates": [8.5417, 47.3769]},
    "end":   {"type": "Point", "coordinates": [8.5500, 47.3800]},
    "mode":  "auto"
  }'
```

Example response (trimmed):

```json
{
  "trip": {
    "status": 0,
    "summary": { "length": 1.2, "time": 90 },
    "legs": [ /* ... maneuvers, shape ... */ ],
    "locations": [ /* ... */ ]
  },
  "excluded_closures": 1,
  "closures": [ /* ClosureResponse objects: id, geometry, closure_type, status, is_bidirectional, source, ... */ ]
}
```

- `trip` is Valhalla's **inner** trip object (its `legs` / `summary` /
  `locations`), passed through untyped.
- `excluded_closures` is the number of active closures that were buffered and
  sent to Valhalla as `exclude_polygons` for this request.
- `closures` is the array of active closures fetched for this route (the same set
  buffered into `exclude_polygons`), returned so clients can display them without
  a separate query. Each item is a `ClosureResponse` (see
  `backend/app/schemas/closure.py`).

## How it works

1. **Fetch closures** — active closures relevant to `mode` are queried
   (`ClosureService.get_active_closures_for_mode`).
2. **Buffer into avoidance polygons** — each closure geometry is buffered into a
   polygon (`SpatialService.buffer_closure`). Buffering is **metric-correct**:
   each geometry is reprojected from WGS84 (degrees) to the UTM zone of its own
   centroid, buffered in metres, then reprojected back — so the radii below are
   true metres anywhere.
3. **Route around them** — the buffered polygons are sent to Valhalla as
   `exclude_polygons`, and the costing model is set from `mode`.

The same closures fetched in step 1 are also returned in the response
(`closures`), so the client can display them without a separate query.

### Closure type and transport mode

The routing filter considers both the closure type and the reported transport
mode. A closure is considered relevant only when **both** include the requested
routing mode.

| Closure type | Auto | Bicycle | Pedestrian |
| ------------ | ---- | ------- | ---------- |
| Construction, accident, maintenance | Yes | Yes | No |
| Event | Yes | No | No |
| Weather, emergency, other | Yes | Yes | Yes |
| Sidewalk repair | No | No | Yes |
| Bike lane closure | No | Yes | No |
| Bridge or tunnel closure | Yes | Yes | Yes |

These are the current filter rules, not a guarantee of conditions on the
ground. The reported transport mode can further restrict the affected modes.
For example, a closure marked for bicycles is not considered for auto routing.
See `backend/app/services/routing_filters.py` for the implementation.

### Buffer rules

| Geometry type          | Treatment |
| ---------------------- | --------- |
| `LineString`           | Buffered by **10 m**. |
| `Point`                | Buffered by **15 m**. |
| `Polygon` / `MultiPolygon` | Used **as-is** (already an area). |

A closure with an unsupported or invalid geometry is logged and skipped rather
than failing the whole route.

## How it differs from calling Valhalla directly

| Aspect            | This endpoint                              | Direct Valhalla call |
| ----------------- | ------------------------------------------ | -------------------- |
| Closure avoidance | Active closures injected as `exclude_polygons` | None |
| Input format      | GeoJSON `Point` (`[lon, lat]`)             | Valhalla `{lat, lon}` locations |
| Response          | `{ trip, excluded_closures, closures }`    | Raw Valhalla response |
| Mode → costing    | Validated `auto`/`bicycle`/`pedestrian`    | Any Valhalla costing |
| Error handling    | Normalised HTTP status + user-safe message | Raw Valhalla errors |

## Error codes

| Status | Meaning |
| ------ | ------- |
| `400`  | Invalid routing request (e.g. unroutable input points). Message: *"Invalid routing request. Please check your selected points."* |
| `404`  | No route exists between the selected points. Message: *"No route found between the selected points."* |
| `500`  | Unexpected server error while building the route. |
| `502`  | Valhalla returned a 5xx upstream error. Message: *"Routing service is temporarily unavailable."* |
| `503`  | Valhalla is unreachable (connection/transport error). Message: *"Routing service is temporarily unavailable."* |
| `504`  | The routing request to Valhalla timed out. Message: *"Routing request timed out. Please try again."* |

## Limitations

- **Geographic coverage depends on the deployed Valhalla tiles.** See the
  [user guide](user-guide.md#explore-a-closure-aware-route) for current coverage.
- **No real-time traffic.** Routing considers only active closures, not live
  traffic, congestion, or travel-time conditions.
- **Active, mode-relevant closures only.** Closures that are not active at the
  routing time (`at`, default now), or that do not affect the requested `mode`,
  are not avoided. Closures with status *Planned* or *Cancelled* are never
  avoided, whatever the time.
- **`start` and `end` must be GeoJSON Points.** Other geometry types are
  rejected by request validation.
