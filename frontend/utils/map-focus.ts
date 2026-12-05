export function getBottomOcclusion(
  map: DOMRect,
  overlays: DOMRect[],
): number {
  let visibleBottom = map.bottom;

  for (const overlay of overlays) {
    if (
      overlay.width > 0 &&
      overlay.height > 0 &&
      overlay.right > map.left &&
      overlay.left < map.right &&
      overlay.bottom > map.top &&
      overlay.top < map.bottom
    ) {
      visibleBottom = Math.min(visibleBottom, Math.max(map.top, overlay.top));
    }
  }

  return map.bottom - visibleBottom;
}

export function focusMapOnClosure(
  map: L.Map,
  points: [number, number][],
  geometryType: 'Point' | 'LineString',
  isMobile: boolean,
) {
  if (!isMobile) {
    if (geometryType === 'Point') {
      map.setView(points[0], 16);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [20, 20] });
    }
    return;
  }

  const overlays = ['closure-list-sheet', 'mobile-navigation']
    .map(id => document.getElementById(id))
    .filter((element): element is HTMLElement => element !== null)
    .map(element => element.getBoundingClientRect());
  const mapRect = map.getContainer().getBoundingClientRect();
  const occlusion = Math.min(
    getBottomOcclusion(mapRect, overlays),
    Math.max(0, mapRect.height - 40),
  );
  map.fitBounds(L.latLngBounds(points), {
    paddingTopLeft: [20, 20],
    paddingBottomRight: [20, 20 + occlusion],
    ...(geometryType === 'Point' ? { maxZoom: 16 } : {}),
  });
}
import L from 'leaflet';
