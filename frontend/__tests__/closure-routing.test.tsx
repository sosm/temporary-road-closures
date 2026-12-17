import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type L from 'leaflet';
import { useClosureRouting } from '../hooks/useClosureRouting';
import { valhallaAPI } from '../services/valhallaApi';

const points = [{ lat: 47, lng: 8 }, { lat: 47.1, lng: 8.1 }] as L.LatLng[];
const route: [number, number][] = [[47, 8], [47.1, 8.1]];

describe('closure geometry routing', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('does not request the same route again when the callback changes', async () => {
        const request = vi.spyOn(valhallaAPI, 'getRouteCoordinates').mockResolvedValue(route);
        const firstCallback = vi.fn();
        const { rerender } = renderHook(
            ({ callback }) => useClosureRouting(points, 'LineString', callback),
            { initialProps: { callback: firstCallback } }
        );
        await act(async () => { await vi.advanceTimersByTimeAsync(500); });
        expect(request).toHaveBeenCalledTimes(1);
        expect(firstCallback).toHaveBeenCalledTimes(1);
        rerender({ callback: vi.fn() });
        await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('aborts and ignores an old result when points change', async () => {
        let resolveOld!: (value: [number, number][]) => void;
        const request = vi.spyOn(valhallaAPI, 'getRouteCoordinates')
            .mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }))
            .mockResolvedValueOnce(route);
        const callback = vi.fn();
        const { rerender, result } = renderHook(
            ({ selected }) => useClosureRouting(selected, 'LineString', callback),
            { initialProps: { selected: points } }
        );
        await act(async () => { await vi.advanceTimersByTimeAsync(500); });
        const oldSignal = request.mock.calls[0][3]!;
        rerender({ selected: [...points, { lat: 47.2, lng: 8.2 } as L.LatLng] });
        expect(oldSignal.aborted).toBe(true);
        await act(async () => { resolveOld(route); });
        expect(callback).not.toHaveBeenCalled();
        await act(async () => { await vi.advanceTimersByTimeAsync(500); });
        expect(request).toHaveBeenCalledTimes(2);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(result.current.hasRoute).toBe(true);
    });
});
