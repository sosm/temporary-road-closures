"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMap } from "react-leaflet";
import L from "leaflet"; 
import { labelFor, PhotonFeature, usePhotonSearch, } from "@/hooks/usePhotonSearch";

interface LocationSearchProps {
    onSelect?: (feature: PhotonFeature) => void;
}

export default function LocationSearch({ onSelect }: LocationSearchProps = {}) {
    const map = useMap();
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState("");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const center = map.getCenter();
    const { results, loading, error, select } = usePhotonSearch(
        query,
        { lat: center.lat, lng: center.lng }
    );

    useEffect(() => {
        const container = searchContainerRef.current;
        if (!container) return;

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.disableScrollPropagation(container);
    }, []);

    return createPortal(
        <div
            ref={searchContainerRef}
            className="absolute right-6 top-6 z-[1000] w-72 max-w-[calc(100%-3.5rem-36px)] md:right-8 md:w-80 md:max-w-[calc(100%-2rem)]"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
        >
            <label htmlFor="map-location-search" className="sr-only">
                Search for a location
            </label>
            <input
                id="map-location-search"
                type="search"
                value={query}
		onChange={(event) => {
                    setQuery(event.target.value);
                    setIsDropdownOpen(true);
                }}
                placeholder="Search for a place…"
                className="h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm shadow-lg"
                aria-busy={loading}
		aria-expanded={isDropdownOpen && (loading || error || results.length > 0)}
                aria-controls="map-location-results"
            />

	    {isDropdownOpen && (loading || error || results.length > 0) && (
                <div
                    id="map-location-results"
                    className="mt-1 overflow-hidden rounded-lg border bg-white shadow-lg"
                    role="listbox"
                    aria-label="Location search results"
                >
                    {loading && (
                        <p className="px-3 py-2 text-sm text-gray-500">Searching…</p>
                    )}
                    {error && (
                        <p className="px-3 py-2 text-sm text-red-600">{error}</p>
                    )}
                    {!loading && !error && results.length === 0 && (
                        <p className="px-3 py-2 text-sm text-gray-500">No results found.</p>
                    )}
                    {results.map((feature, index) => (
                        <button
                            key={`${feature.geometry.coordinates.join(",")}-${index}`}
                            type="button"
                            role="option"
                            aria-selected="false"
                            className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
                            onClick={() => {
                                select(feature, (selectedFeature) => {
				    setIsDropdownOpen(false);
                                    setQuery(labelFor(selectedFeature));
                                    if (onSelect) {
                                        onSelect(selectedFeature);
                                    } else {
                                        const [longitude, latitude] =
                                            selectedFeature.geometry.coordinates;
                                        map.flyTo(
                                            [latitude, longitude],
                                            Math.max(map.getZoom(), 15)
                                        );
                                    }
                                });
                            }}
                        >
                            {labelFor(feature) || "Unnamed location"}
                        </button>
                    ))}
                </div>
            )}
        </div>,
        map.getContainer()
    );
}
