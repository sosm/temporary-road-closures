import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import ClosureForm from '@/components/Forms/ClosureForm';
import EditClosureForm from '@/components/Forms/EditClosureForm';
import { createClosurePopup } from '@/components/Map/MapComponent';
import { Closure } from '@/services/api';
import { escapeHtml } from '@/utils/escape-html';

vi.mock('@/context/ClosuresContext', () => ({
    useClosures: () => ({
        state: { isAuthenticated: true, loading: false, editLoading: false },
        createClosure: vi.fn(),
        updateClosure: vi.fn(),
    }),
}));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('leaflet/dist/leaflet.css', () => ({}));

const closure = {
    id: 1,
    description: 'Existing road closure',
    closure_type: 'construction',
    source: 'City',
    geometry: { type: 'Point', coordinates: [0, 0] },
    start_time: '2026-01-01T10:00:00Z',
    end_time: '2026-01-01T12:00:00Z',
    confidence_level: 7,
    status: 'active',
    transport_mode: 'all',
} as Closure;

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

it('limits and validates the create form text fields', async () => {
    render(<ClosureForm isOpen onClose={vi.fn()} onPointsSelect={vi.fn()} isSelectingPoints={false} />);
    const description = screen.getByPlaceholderText('Describe the road closure...') as HTMLTextAreaElement;
    expect(description.maxLength).toBe(1000);
    fireEvent.change(description, { target: { value: 'x'.repeat(1001) } });
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Description must be at most 1000 characters')).toBeTruthy();

    fireEvent.change(description, { target: { value: 'x'.repeat(1000) } });
    fireEvent.click(screen.getByDisplayValue('construction'));
    fireEvent.click(screen.getByDisplayValue('LineString'));
    fireEvent.click(screen.getByDisplayValue('7'));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    const source = await screen.findByPlaceholderText('e.g., City of Chicago, CPD District 1') as HTMLInputElement;
    const attribution = screen.getByPlaceholderText('e.g., © City Transportation Department') as HTMLInputElement;
    const license = screen.getByPlaceholderText('e.g., CC BY 4.0, ODbL') as HTMLInputElement;
    expect([source.maxLength, attribution.maxLength, license.maxLength]).toEqual([100, 500, 100]);

    fireEvent.change(source, { target: { value: 'x'.repeat(101) } });
    fireEvent.change(attribution, { target: { value: 'x'.repeat(501) } });
    fireEvent.change(license, { target: { value: 'x'.repeat(101) } });
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Source must be at most 100 characters')).toBeTruthy();
    expect(await screen.findByText('Attribution must be at most 500 characters')).toBeTruthy();
    expect(screen.getByText('Data license must be at most 100 characters')).toBeTruthy();
    fireEvent.change(source, { target: { value: 'x'.repeat(100) } });
    fireEvent.change(attribution, { target: { value: 'x'.repeat(500) } });
    fireEvent.change(license, { target: { value: 'x'.repeat(100) } });
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(screen.getByText('Closure Summary')).toBeTruthy());
});

it('validates existing overlong values in the edit form', async () => {
    render(<EditClosureForm isOpen onClose={vi.fn()} closure={{ ...closure, description: 'x'.repeat(1001) }} />);
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Description must be at most 1000 characters')).toBeTruthy();
});

it('escapes user-supplied popup text without dropping its contents', () => {
    expect(escapeHtml(`<road & "bridge"> 'closed'`))
        .toBe('&lt;road &amp; &quot;bridge&quot;&gt; &#39;closed&#39;');

    const popup = document.createElement('div');
    popup.innerHTML = createClosurePopup({
        ...closure,
        description: '<img src=x onerror=alert(1)>',
        source: 'City & County',
        attribution: '<City>',
        data_license: 'CC BY',
    });
    expect(popup.querySelector('img')).toBeNull();
    expect(popup.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(popup.textContent).toContain('City & County');
    expect(popup.textContent).toContain('<City>');
    expect(popup.textContent).toContain('CC BY');
    expect(popup.querySelector('.closure-popup')?.getAttribute('style')).toContain('overflow-wrap:anywhere');
});
