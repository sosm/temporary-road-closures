"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

export function MapSizeInvalidator() {
  const map = useMap();

  useEffect(() => {
    let frame: number | null = null;
    const invalidateSize = () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }

      frame = window.requestAnimationFrame(() => {
        frame = null;
        map.invalidateSize({ pan: false, debounceMoveend: true });
      });
    };

    const observer = new ResizeObserver(invalidateSize);
    observer.observe(map.getContainer());
    window.addEventListener("resize", invalidateSize);
    window.visualViewport?.addEventListener("resize", invalidateSize);
    invalidateSize();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", invalidateSize);
      window.visualViewport?.removeEventListener("resize", invalidateSize);
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [map]);

  return null;
}
