import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RoutingForm from '@/components/Demo/RoutingForm';
import { createClosurePopup } from '@/components/Map/MapComponent';
import { Closure } from '@/services/api';
import {
    closureTestTime,
    fromDateTimeLocal,
    isClosureActiveAt,
    routingTestUrl,
    toDateTimeLocal,
} from '@/utils/routing-time';

vi.mock('@/context/ClosuresContext', () => ({
    useClosures: () => ({ state: {}, fetchClosures: vi.fn() }),
}));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('@/hooks/usePhotonSearch', () => ({
    labelFor: () => '',
    usePhotonSearch: () => ({ results: [], loading: false, error: null, select: vi.fn() }),
}));

afterEach(cleanup);

const closureWindow = { start_time: '2027-01-08T10:00:00Z', end_time: '2027-01-08T20:00:00Z' };

describe('closureTestTime', () => {
    it('picks the middle of the closure closureWindow', () => {
        expect(closureTestTime(closureWindow).toISOString()).toBe('2027-01-08T15:00:00.000Z');
    });

    it('accepts the postgres timestamp format', () => {
        const time = closureTestTime({ start_time: '2027-01-08 10:00:00+00', end_time: '2027-01-08 12:00:00+00' });
        expect(time.toISOString()).toBe('2027-01-08T11:00:00.000Z');
    });

    it('uses one hour after the start when the closure has no end', () => {
        expect(closureTestTime({ start_time: closureWindow.start_time, end_time: null }).toISOString())
            .toBe('2027-01-08T11:00:00.000Z');
    });

    it('builds a routing link with the time', () => {
        expect(routingTestUrl(closureWindow)).toBe('/closure-aware-routing?at=2027-01-08T15%3A00%3A00.000Z');
    });
});

describe('datetime-local conversion', () => {
    it('round-trips a time through the input format', () => {
        const local = toDateTimeLocal('2027-01-08T15:00:00.000Z');
        expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
        expect(fromDateTimeLocal(local)).toBe('2027-01-08T15:00:00.000Z');
    });

    it('treats missing or invalid values as now', () => {
        expect(toDateTimeLocal(null)).toBe('');
        expect(toDateTimeLocal('not a date')).toBe('');
        expect(fromDateTimeLocal('')).toBeUndefined();
    });
});

describe('isClosureActiveAt', () => {
    it('includes the start and excludes the end, like the backend', () => {
        expect(isClosureActiveAt(closureWindow, new Date('2027-01-08T09:59:00Z'))).toBe(false);
        expect(isClosureActiveAt(closureWindow, new Date('2027-01-08T10:00:00Z'))).toBe(true);
        expect(isClosureActiveAt(closureWindow, new Date('2027-01-08T19:59:00Z'))).toBe(true);
        expect(isClosureActiveAt(closureWindow, new Date('2027-01-08T20:00:00Z'))).toBe(false);
    });

    it('treats a closure without an end as open-ended', () => {
        expect(isClosureActiveAt({ ...closureWindow, end_time: null }, new Date('2030-01-01T00:00:00Z'))).toBe(true);
    });
});

describe('closure popup', () => {
    const closure = {
        id: 7,
        description: 'Bridge works',
        closure_type: 'construction',
        source: 'City',
        geometry: { type: 'Point', coordinates: [8.5, 47.4] },
        ...closureWindow,
        confidence_level: 7,
        status: 'active',
        transport_mode: 'all',
        duration_hours: 10,
    } as unknown as Closure;

    const popupLink = (c: Closure) => {
        const popup = document.createElement('div');
        popup.innerHTML = createClosurePopup(c);
        return Array.from(popup.querySelectorAll('a')).find(a => a.textContent?.includes('Test routing'));
    };

    it('links active closures to routing at a time during the closure', () => {
        expect(popupLink(closure)?.getAttribute('href')).toBe(routingTestUrl(closure));
    });

    it('has no test link for closures routing ignores', () => {
        expect(popupLink({ ...closure, status: 'planned' } as Closure)).toBeUndefined();
    });
});

describe('RoutingForm departure time', () => {
    const renderForm = (departureTime: string) => {
        const onDepartureTimeChange = vi.fn();
        render(
            <RoutingForm
                sourcePoint={null}
                destinationPoint={null}
                mapCenter={null}
                transportationMode="auto"
                onSourceChange={vi.fn()}
                onDestinationChange={vi.fn()}
                onTransportationModeChange={vi.fn()}
                departureTime={departureTime}
                onDepartureTimeChange={onDepartureTimeChange}
                onCalculateRoute={vi.fn()}
                onClearRoute={vi.fn()}
                isCalculating={false}
                route={null}
                directRoute={null}
                error={null}
                isSelectingSource={false}
                isSelectingDestination={false}
                onSelectionToggle={vi.fn()}
            />
        );
        return onDepartureTimeChange;
    };

    it('reports a chosen time', () => {
        const onChange = renderForm('');
        fireEvent.change(screen.getByLabelText(/departure time/i), { target: { value: '2027-01-08T15:00' } });
        expect(onChange).toHaveBeenCalledWith('2027-01-08T15:00');
    });

    it('resets to now with the Now button', () => {
        const onChange = renderForm('2027-01-08T15:00');
        fireEvent.click(screen.getByRole('button', { name: 'Now' }));
        expect(onChange).toHaveBeenCalledWith('');
    });
});
