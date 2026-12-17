import { useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import { toast } from 'sonner';
import { valhallaAPI } from '@/services/valhallaApi';

// this is extracted for testability

type RouteCoordinates = [number, number][];
type RouteStats = { distance_km: number; points_count: number; direct_distance: number };

function distance(a: [number, number], b: [number, number]): number {
    const radians = Math.PI / 180;
    const dLat = (b[0] - a[0]) * radians;
    const dLon = (b[1] - a[1]) * radians;
    const h = Math.sin(dLat / 2) ** 2 +
        Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function useClosureRouting(
    selectedPoints: L.LatLng[],
    geometryType: 'Point' | 'LineString',
    onRouteCalculated?: (coordinates: RouteCoordinates, stats: RouteStats) => void
) {
    const callbackRef = useRef(onRouteCalculated);
    useEffect(() => {
        callbackRef.current = onRouteCalculated;
    }, [onRouteCalculated]);

    const [routingState, setRoutingState] = useState<{
        points: L.LatLng[];
        geometryType: 'Point' | 'LineString';
        isRouting: boolean;
        hasRoute: boolean;
        routeCoordinates: RouteCoordinates;
        error?: string;
    }>({
        points: selectedPoints,
        geometryType,
        isRouting: false,
        hasRoute: false,
        routeCoordinates: []
    });

    useEffect(() => {
        const controller = new AbortController();
        if (geometryType !== 'LineString' || selectedPoints.length < 2) {
            return () => controller.abort();
        }

        const timer = setTimeout(async () => {
            setRoutingState({
                points: selectedPoints, geometryType,
                isRouting: true, hasRoute: false, routeCoordinates: []
            });
            try {
                const coordinates = await valhallaAPI.getRouteCoordinates(
                    selectedPoints.map(point => ({ lat: point.lat, lon: point.lng, type: 'break' })),
                    'auto',
                    true,
                    controller.signal
                );
                if (controller.signal.aborted) return;
                const distanceKm = coordinates.slice(1).reduce(
                    (sum, point, index) => sum + distance(coordinates[index], point), 0
                );
                const first = selectedPoints[0];
                const last = selectedPoints[selectedPoints.length - 1];
                setRoutingState({
                    points: selectedPoints, geometryType,
                    isRouting: false, hasRoute: true, routeCoordinates: coordinates
                });
                callbackRef.current?.(coordinates, {
                    distance_km: distanceKm,
                    points_count: coordinates.length,
                    direct_distance: distance([first.lat, first.lng], [last.lat, last.lng])
                });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error('Routing failed:', error);
                const message = error instanceof Error ? error.message : 'Failed to calculate route';
                setRoutingState({
                    points: selectedPoints, geometryType,
                    isRouting: false, hasRoute: false, routeCoordinates: [], error: message
                });
                toast.error(`Routing failed: ${message}`);
            }
        }, 500);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [selectedPoints, geometryType]);

    return routingState.points === selectedPoints && routingState.geometryType === geometryType
        ? routingState
        : { isRouting: false, hasRoute: false, routeCoordinates: [], error: undefined };
}
