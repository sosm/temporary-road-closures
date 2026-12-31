import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Closure } from '@/services/api';
import { calculateValhallaRoute, toCalculatedRoute } from '@/services/comparisonRouting';

const start = { lat: 47.37, lng: 8.54 };
const end = { lat: 47.38, lng: 8.55 };
const trip = {
    legs: [{ shape: '??AB' }],
    summary: { length: 1.2, time: 91 },
};

function closure(geometry: Closure['geometry'], overrides: Partial<Closure> = {}): Closure {
    return {
        status: 'active', transport_mode: 'all', closure_type: 'other',
        geometry, ...overrides,
    } as Closure;
}

describe('route comparison', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('uses the shared Valhalla client without exclusions for the baseline', async () => {
        const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { trip } });
        const route = await calculateValhallaRoute(start, end, 'bicycle');

        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][1]).toEqual({
            locations: [
                { lat: 47.37, lon: 8.54, type: 'break' },
                { lat: 47.38, lon: 8.55, type: 'break' },
            ],
            costing: 'bicycle',
            directions_options: { units: 'kilometers', format: 'json' },
        });
        expect(route).toEqual({
            coordinates: [[0, 0], [0.000001, -0.000002]],
            distance: 1.2, duration: 91 / 60, avoidedClosures: 0, excludedPoints: [],
        });
    });

    it('converts GeoJSON to Valhalla locations and counts a line only once', async () => {
        const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { trip } });
        const route = await calculateValhallaRoute(start, end, 'auto', [
            closure({ type: 'Point', coordinates: [8.49, 47.29] }, { status: 'expired' }),
            closure({ type: 'Point', coordinates: [8.50, 47.30] }, { transport_mode: 'foot' }),
            closure({ type: 'Point', coordinates: [8.51, 47.31] }),
            closure({ type: 'LineString', coordinates: [[8.52, 47.32], [8.53, 47.33]] }),
        ]);

        expect(post.mock.calls[0][1]).toMatchObject({
            exclude_locations: [
                { lat: 47.31, lon: 8.51 }, { lat: 47.32, lon: 8.52 }, { lat: 47.33, lon: 8.53 },
            ],
        });
        expect(route.excludedPoints).toEqual([[47.31, 8.51], [47.32, 8.52], [47.33, 8.53]]);
        expect(route.avoidedClosures).toBe(2);
    });

    it('reports only the 49 point closures sent when 52 are active', async () => {
        const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { trip } });
        const closures = Array.from({ length: 52 }, (_, i) =>
            closure({ type: 'Point', coordinates: [8 + i / 1000, 47] })
        );
        const route = await calculateValhallaRoute(start, end, 'auto', closures);

        expect(post.mock.calls[0][1]).toMatchObject({
            exclude_locations: route.excludedPoints.map(([lat, lon]) => ({ lat, lon })),
        });
        expect(route.excludedPoints).toHaveLength(49);
        expect(route.avoidedClosures).toBe(49);
    });

    it('counts a line crossing the point limit once and skips subsequent closures', async () => {
        const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { trip } });
        const line = Array.from({ length: 51 }, (_, i) => [8 + i / 1000, 47]);
        const route = await calculateValhallaRoute(start, end, 'auto', [
            closure({ type: 'LineString', coordinates: line }),
            closure({ type: 'Point', coordinates: [8.8, 47.1] }),
        ]);

        expect(post.mock.calls[0][1]).toMatchObject({
            exclude_locations: line.slice(0, 49).map(([lon, lat]) => ({ lat, lon })),
        });
        expect(route.excludedPoints).toHaveLength(49);
        expect(route.avoidedClosures).toBe(1);
    });

    it('preserves the backend closure count and rejects missing shapes', () => {
        expect(toCalculatedRoute(trip, 7)).toMatchObject({ avoidedClosures: 7, excludedPoints: [] });
        expect(() => toCalculatedRoute({ ...trip, legs: [] }, 0)).toThrow('No route shape returned');
    });
});
