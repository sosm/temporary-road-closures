import { describe, expect, it } from 'vitest';
import { isBboxTooLarge, normalizeLongitude } from '@/utils/bbox';

describe('bbox helpers', () => {
    it('normalizes longitude for Leaflet world wrapping', () => {
        expect(normalizeLongitude(350)).toBe(-10);
        expect(normalizeLongitude(-181)).toBe(179);
    });

    it('detects an area larger than the server limit', () => {
        expect(isBboxTooLarge({
            west: -90,
            east: -80,
            south: 40,
            north: 50,
        }, 25)).toBe(true);
    });

    it('allows a bbox within the server limit', () => {
        expect(isBboxTooLarge({
            west: -87.7,
            east: -87.6,
            south: 41.8,
            north: 41.9,
        }, 25)).toBe(false);
    });

    it('does not reject antimeridian splits as a single world-wide bbox', () => {
        expect(isBboxTooLarge({
            west: 170,
            east: -160,
            south: 50,
            north: 60,
        }, 25)).toBe(false);
    });
});
