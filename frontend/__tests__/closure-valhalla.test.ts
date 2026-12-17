import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ValhallaAPI } from '../services/valhallaApi';

const locations = [{ lat: 47, lon: 8 }, { lat: 47.1, lon: 8.1 }];
const response = { trip: { legs: [], summary: { length: 0 } } };
const failure = (status: number) => ({ isAxiosError: true, response: { status } });

describe('closure Valhalla routing', () => {
    afterEach(() => vi.restoreAllMocks());

    it('uses the internal backend with all selected points and access setting', async () => {
        const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: response });
        await new ValhallaAPI().getRouteCoordinates(locations, 'auto', true);
        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toContain('/api/v1/routing/geometry');
        expect(post.mock.calls[0][1]).toEqual({ locations, costing: 'auto', ignore_access: true });
    });

    it.each([400, 404])('falls back to the public service on internal %s', async status => {
        const post = vi.spyOn(axios, 'post')
            .mockRejectedValueOnce(failure(status))
            .mockResolvedValueOnce({ data: response });
        await new ValhallaAPI('https://example.test/route').getRouteCoordinates(locations, 'auto', true);
        expect(post).toHaveBeenCalledTimes(2);
        expect(post.mock.calls[1][0]).toBe('https://example.test/route');
    });

    it.each([500, 503, 504])('does not fall back on internal %s', async status => {
        const post = vi.spyOn(axios, 'post').mockRejectedValue(failure(status));
        await expect(new ValhallaAPI().getRouteCoordinates(locations)).rejects.toEqual(failure(status));
        expect(post).toHaveBeenCalledTimes(1);
    });

    it('does not fall back after cancellation', async () => {
        const controller = new AbortController();
        controller.abort();
        const post = vi.spyOn(axios, 'post').mockRejectedValue(failure(400));
        await expect(new ValhallaAPI().getRouteCoordinates(locations, 'auto', true, controller.signal))
            .rejects.toEqual(failure(400));
        expect(post).toHaveBeenCalledTimes(1);
    });
});
