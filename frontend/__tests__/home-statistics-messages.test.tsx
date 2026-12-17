import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Hero from '@/components/Home/Hero';
import api from '@/services/api';
import { systemMessagesApi } from '@/services/systemMessages';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it('shows global counts and active messages from the API', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { total_closures: 1234, valid_closures: 12, upcoming_closures: 8 } });
    vi.spyOn(systemMessagesApi, 'active').mockResolvedValue([{
        id: 1, type: 'operational', message: 'Maintenance tonight',
        created_at: '2026-01-01T00:00:00Z', end_date: null,
    }]);
    render(<Hero />);
    expect(await screen.findByText('1,234')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('Maintenance tonight')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/api/v1/closures/statistics/summary');
});

it('reports unavailable data rather than showing zero or no messages', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(api, 'get').mockRejectedValue(new Error('offline'));
    vi.spyOn(systemMessagesApi, 'active').mockRejectedValue(new Error('offline'));
    render(<Hero />);
    await waitFor(() => expect(screen.getByText('Statistics are currently unavailable.')).toBeTruthy());
    expect(screen.getByText('System messages are currently unavailable.')).toBeTruthy();
    expect(screen.queryByText('No current messages.')).toBeNull();
});
