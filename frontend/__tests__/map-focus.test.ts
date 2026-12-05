import { afterEach, describe, expect, it, vi } from 'vitest';
import L from 'leaflet';
import { focusMapOnClosure, getBottomOcclusion } from '@/utils/map-focus';

describe('mobile map occlusion', () => {
  const map = new DOMRect(0, 0, 390, 700);

  it('uses the top of the drawer rather than the bottom navigation', () => {
    expect(getBottomOcclusion(map, [
      new DOMRect(0, 326, 390, 310),
      new DOMRect(0, 633, 390, 67),
    ])).toBe(374);
  });

  describe('focusing a closure', () => {
    let map: L.Map;

    afterEach(() => {
      map?.remove();
      document.body.replaceChildren();
    });

    function createMap(withDrawer: boolean) {
      const container = document.createElement('div');
      Object.defineProperties(container, {
        clientWidth: { value: 390 },
        clientHeight: { value: 700 },
      });
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 700));
      document.body.append(container);

      const nav = document.createElement('div');
      nav.id = 'mobile-navigation';
      vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 633, 390, 67));
      document.body.append(nav);

      if (withDrawer) {
        const drawer = document.createElement('div');
        drawer.id = 'closure-list-sheet';
        vi.spyOn(drawer, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 326, 390, 310));
        document.body.append(drawer);
      }

      map = L.map(container, { zoomAnimation: false }).setView([41.87, -87.62], 13);
      return map;
    }

    it('centers a point in the uncovered area at zoom 16', () => {
      const map = createMap(true);
      const point: [number, number] = [41.869, -87.618];
      focusMapOnClosure(map, [point], 'Point', true);
      expect(map.getZoom()).toBe(16);
      expect(map.latLngToContainerPoint(point).y).toBeCloseTo(163, 0);
    });

    it('fits a line within the uncovered area', () => {
      const map = createMap(true);
      const points: [number, number][] = [[41.8756, -87.6244], [41.8738, -87.618]];
      focusMapOnClosure(map, points, 'LineString', true);
      for (const point of points) {
        const pixel = map.latLngToContainerPoint(point);
        expect(pixel.y).toBeGreaterThanOrEqual(20);
        expect(pixel.y).toBeLessThanOrEqual(306);
        expect(pixel.x).toBeGreaterThanOrEqual(20);
        expect(pixel.x).toBeLessThanOrEqual(370);
      }
    });

    it('accounts for the navigation alone when the drawer is closed', () => {
      const map = createMap(false);
      const point: [number, number] = [41.869, -87.618];
      focusMapOnClosure(map, [point], 'Point', true);
      expect(Math.abs(map.latLngToContainerPoint(point).y - 316.5)).toBeLessThanOrEqual(1);
    });

    it('keeps desktop points centered in the whole map', () => {
      const map = createMap(true);
      const point: [number, number] = [41.869, -87.618];
      focusMapOnClosure(map, [point], 'Point', false);
      expect(map.latLngToContainerPoint(point).y).toBe(350);
    });
  });

  it('uses the navigation when the drawer is closed', () => {
    expect(getBottomOcclusion(map, [new DOMRect(0, 633, 390, 67)])).toBe(67);
  });

  it('ignores hidden and non-intersecting overlays', () => {
    expect(getBottomOcclusion(map, [
      new DOMRect(0, 0, 0, 0),
      new DOMRect(400, 300, 100, 400),
      new DOMRect(0, 710, 390, 60),
    ])).toBe(0);
  });

  it('clamps an overlay extending above the map to the map top', () => {
    expect(getBottomOcclusion(map, [new DOMRect(0, -30, 390, 730)])).toBe(700);
  });
});
