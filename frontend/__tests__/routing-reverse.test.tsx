import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RoutingForm from '@/components/Demo/RoutingForm';

vi.mock('@/hooks/usePhotonSearch', () => ({
    labelFor: () => '',
    usePhotonSearch: () => ({ results: [], loading: false, error: null, select: vi.fn() }),
}));

afterEach(cleanup);

function renderForm(props: Partial<React.ComponentProps<typeof RoutingForm>> = {}) {
    const onReverseRoute = vi.fn();
    render(
        <RoutingForm
            sourcePoint={null}
            destinationPoint={null}
            mapCenter={null}
            transportationMode="auto"
            onSourceChange={vi.fn()}
            onDestinationChange={vi.fn()}
            onTransportationModeChange={vi.fn()}
            onCalculateRoute={vi.fn()}
            onClearRoute={vi.fn()}
            onReverseRoute={onReverseRoute}
            isCalculating={false}
            route={null}
            directRoute={null}
            error={null}
            isSelectingSource={false}
            isSelectingDestination={false}
            onSelectionToggle={vi.fn()}
            {...props}
        />
    );
    return { onReverseRoute };
}

it('asks the page to reverse the route when the button is clicked', () => {
    const { onReverseRoute } = renderForm({
        sourcePoint: { lat: 47, lng: 8, address: 'Zurich' },
        destinationPoint: { lat: 46.9, lng: 7.4, address: 'Bern' },
    });
    fireEvent.click(screen.getByRole('button', { name: /reverse route/i }));
    expect(onReverseRoute).toHaveBeenCalledTimes(1);
});

it('swaps typed origin and destination text', () => {
    renderForm();
    const source = screen.getByPlaceholderText('Starting address or place') as HTMLInputElement;
    const destination = screen.getByPlaceholderText('Destination address or place') as HTMLInputElement;
    fireEvent.change(source, { target: { value: 'Zurich' } });
    fireEvent.change(destination, { target: { value: 'Bern' } });

    fireEvent.click(screen.getByRole('button', { name: /reverse route/i }));

    expect(source.value).toBe('Bern');
    expect(destination.value).toBe('Zurich');
});

it('disables reversing while a route is being calculated', () => {
    renderForm({ isCalculating: true });
    expect((screen.getByRole('button', { name: /reverse route/i }) as HTMLButtonElement).disabled).toBe(true);
});
