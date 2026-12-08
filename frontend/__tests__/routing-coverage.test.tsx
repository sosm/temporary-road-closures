import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RoutingCoverage from '@/components/Demo/RoutingCoverage';

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

describe('routing coverage', () => {
    it('displays the configured coverage and links to the user guide', () => {
        vi.stubEnv('NEXT_PUBLIC_ROUTING_COVERAGE', 'Europe');
        render(<RoutingCoverage />);

        expect(screen.getByText('Coverage: Europe')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Details' }).getAttribute('href'))
            .toBe('/docs#explore-a-closure-aware-route');
    });

    it('links to the user guide without claiming coverage when unset', () => {
        vi.stubEnv('NEXT_PUBLIC_ROUTING_COVERAGE', '');
        render(<RoutingCoverage />);

        expect(screen.getByText('Routing coverage:')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'See details' }).getAttribute('href'))
            .toBe('/docs#explore-a-closure-aware-route');
    });
});
