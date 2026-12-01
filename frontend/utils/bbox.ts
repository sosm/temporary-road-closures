export interface GeographicBoundingBox {
    north: number;
    south: number;
    east: number;
    west: number;
}

export function normalizeLongitude(longitude: number): number {
    return ((longitude + 180) % 360 + 360) % 360 - 180;
}

export function isBboxTooLarge(
    bbox: GeographicBoundingBox,
    maxArea: number,
): boolean {
    const west = normalizeLongitude(bbox.west);
    const east = normalizeLongitude(bbox.east);

    // The backend normalises and splits antimeridian crossings instead of
    // applying the area limit to a world-wide east/west envelope.
    if (west > east) {
        return false;
    }

    const width = east - west;
    const height = bbox.north - bbox.south;

    if (!Number.isFinite(width) || !Number.isFinite(height)) {
        return false;
    }

    return width * height > maxArea;
}
