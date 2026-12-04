import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import DemoControlPanel from '../components/Demo/DemoControlPanel';
import api, { closuresApi, refreshBackendAvailability } from '../services/api';

vi.mock('@/context/ClosuresContext', () => ({
    useClosures: () => ({ state: { isAuthenticated: false } }),
}));

const defaultAdapter = api.defaults.adapter;

afterEach(() => {
    cleanup();
    api.defaults.adapter = defaultAdapter;
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it('recovers the offline panel with one shared retry and stops probing once healthy', async () => {
    vi.useFakeTimers();
    let finishRetry!: (response: Response) => void;
    const retry = new Promise<Response>(resolve => { finishRetry = resolve; });
    const fetchHealth = vi.fn()
        .mockRejectedValueOnce(new TypeError('Offline'))
        .mockReturnValueOnce(retry);
    vi.stubGlobal('fetch', fetchHealth);
    await refreshBackendAvailability();

    render(<DemoControlPanel />);
    fireEvent.click(screen.getByRole('button', { name: /server status/i }));
    expect(screen.getByText('Backend Offline')).toBeTruthy();

    await act(() => vi.advanceTimersByTimeAsync(5000));
    const area = closuresApi.getMaxBboxArea();
    expect(fetchHealth).toHaveBeenCalledTimes(2);
    await act(async () => {
        finishRetry(Response.json({ status: 'healthy', max_bbox_area: 25 }));
        expect(await area).toBe(25);
    });
    expect(screen.getByText('Backend Available')).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(10000));
    expect(fetchHealth).toHaveBeenCalledTimes(2);
});

it('shows Backend Offline immediately during a slow health retry after an outage', async () => {
    vi.useFakeTimers();
    let finishRetry!: (response: Response) => void;
    const retry = new Promise<Response>(resolve => { finishRetry = resolve; });
    const fetchHealth = vi.fn()
        .mockResolvedValueOnce(Response.json({ status: 'healthy', max_bbox_area: 25 }))
        .mockReturnValueOnce(retry);
    vi.stubGlobal('fetch', fetchHealth);
    await refreshBackendAvailability();

    render(<DemoControlPanel />);
    fireEvent.click(screen.getByRole('button', { name: /server status/i }));
    expect(screen.getByText('Backend Available')).toBeTruthy();

    api.defaults.adapter = () => Promise.reject(new Error('Network Error'));
    await expect(closuresApi.getClosures()).rejects.toThrow('Network Error');

    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(fetchHealth).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Backend Offline')).toBeTruthy();
    expect(screen.queryByText('Checking...')).toBeNull();

    await act(async () => {
        finishRetry(Response.json({ status: 'healthy', max_bbox_area: 25 }));
    });
    expect(screen.getByText('Backend Available')).toBeTruthy();
});
