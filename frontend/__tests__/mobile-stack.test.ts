import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobileResponsiveStack } from '@/components/Layout/MobileResponsiveStack';

vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => true }));

afterEach(cleanup);

describe('mobile drawer reset', () => {
  it('returns to peek without temporarily removing the drawer', () => {
    const renderStack = (resetKey: number) => (
      <MobileResponsiveStack id="closure-list-sheet" isOpen resetKey={resetKey} header="Header">
        Content
      </MobileResponsiveStack>
    );
    const { rerender } = render(renderStack(0));
    fireEvent.click(screen.getByRole('button', { name: 'Expand list' }));
    expect(document.getElementById('closure-list-sheet')?.className).toContain('h-[50vh]');

    rerender(renderStack(1));
    const drawer = document.getElementById('closure-list-sheet');
    expect(drawer).not.toBeNull();
    expect(drawer?.className).toContain('h-[260px]');
  });
});
