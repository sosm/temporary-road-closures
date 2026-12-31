import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ClosuresListPanel from '@/components/Map/ClosuresListPanel';
import { Closure } from '@/services/api';
import { routingTestUrl } from '@/utils/routing-time';

const state = vi.hoisted(() => ({
    current: { closures: [] as unknown[], selectedClosure: null as unknown },
}));

vi.mock('@/context/ClosuresContext', () => ({
    useClosures: () => ({
        state: { ...state.current, loading: false, isAuthenticated: false, user: null, bboxTooLarge: false },
        selectClosure: vi.fn(),
        startEditingClosure: vi.fn(),
        canEditClosure: () => false,
        deleteClosure: vi.fn(),
    }),
}));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/Map/ClosureVoting', () => ({ default: () => null }));
vi.mock('@/components/Map/ClosureVoteTally', () => ({ default: () => null }));

afterEach(cleanup);

const upcoming = {
    id: 3,
    description: 'Future bridge works',
    closure_type: 'construction',
    source: 'City',
    geometry: { type: 'Point', coordinates: [8.5, 47.4] },
    start_time: '2099-01-08T10:00:00Z',
    end_time: '2099-01-08T20:00:00Z',
    confidence_level: 7,
    status: 'active',
    transport_mode: 'all',
    is_valid: true,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
} as unknown as Closure;

const renderWith = (closure: Closure, selected: boolean) => {
    state.current = { closures: [closure], selectedClosure: selected ? closure : null };
    render(<ClosuresListPanel isOpen onClose={vi.fn()} />);
    return screen.queryByRole('link', { name: /test routing/i });
};

it('offers a test routing link on the selected upcoming closure', () => {
    expect(renderWith(upcoming, true)?.getAttribute('href')).toBe(routingTestUrl(upcoming));
});

it('shows the link only on the selected card', () => {
    expect(renderWith(upcoming, false)).toBeNull();
});

it('has no link for planned closures, which routing never avoids', () => {
    expect(renderWith({ ...upcoming, status: 'planned' } as Closure, true)).toBeNull();
});
