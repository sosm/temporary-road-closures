import type { Closure } from './api';
import { decodePolyline, valhallaAPI, type RoutePoint, type ValhallaLeg, type ValhallaTrip } from './valhallaApi';
import { doesClosureAffectMode, type TransportationMode } from '@/utils/routing-utils';

export interface CalculatedRoute {
    coordinates: [number, number][];
    distance: number;
    duration: number;
    avoidedClosures: number;
    excludedPoints: [number, number][];
}

// Both the backend and direct Valhalla return a single leg for a two-point route.
export function toCalculatedRoute(
    trip: {
        legs: Pick<ValhallaLeg, 'shape'>[];
        summary: Pick<ValhallaTrip['summary'], 'length' | 'time'>;
    },
    avoidedClosures: number,
    excludedPoints: [number, number][] = [],
): CalculatedRoute {
    const shape = trip?.legs?.[0]?.shape;
    if (!shape) throw new Error('No route shape returned');

    return {
        coordinates: decodePolyline(shape),
        distance: trip.summary.length,
        duration: trip.summary.time / 60,
        avoidedClosures,
        excludedPoints,
    };
}

// Keep the fallback's existing request limit. Only count closures represented
// in the request, even when one LineString fills the remaining slots.
const MAX_EXCLUDED_POINTS = 49;

export async function calculateValhallaRoute(
    source: RoutePoint,
    destination: RoutePoint,
    mode: TransportationMode,
    closures: Closure[] = [],
): Promise<CalculatedRoute> {
    const points: [number, number][] = [];
    let avoidedClosures = 0;
    for (const closure of closures) {
        if (points.length === MAX_EXCLUDED_POINTS) break;
        if (!closure.geometry || !doesClosureAffectMode(closure, mode)) continue;

        const { type, coordinates } = closure.geometry;
        const before = points.length;
        if (type === 'Point') {
            const [lng, lat] = coordinates as number[];
            points.push([lat, lng]);
        } else if (type === 'LineString') {
            for (const [lng, lat] of coordinates as number[][]) {
                points.push([lat, lng]);
                if (points.length === MAX_EXCLUDED_POINTS) break;
            }
        }
        if (points.length > before) avoidedClosures++;
    }

    const { trip } = await valhallaAPI.getRoute({
        locations: [
            { lat: source.lat, lon: source.lng, type: 'break' },
            { lat: destination.lat, lon: destination.lng, type: 'break' },
        ],
        costing: mode,
        directions_options: { units: 'kilometers', format: 'json' },
        ...(points.length > 0 && {
            exclude_locations: points.map(([lat, lon]) => ({ lat, lon })),
        }),
    });
    return toCalculatedRoute(trip, avoidedClosures, points);
}
