"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMap } from "react-leaflet";
import L from "leaflet"; 

interface PhotonFeature {
    geometry: {
        coordinates: [number, number]; // [longitude, latitude]
    };
    properties: {
        name?: string;
        housenumber?: string;
        street?: string;
        city?: string;
        state?: string;
        country?: string;
    };
}

interface PhotonResponse {
    features: PhotonFeature[];
}

interface LocationSearchProps {
    onSelect?: (feature: PhotonFeature) => void;
}

function labelFor(feature: PhotonFeature): string {
    const { properties } = feature;
    return [
        properties.name,
        properties.housenumber,
        properties.street,
        properties.city,
        properties.state,
        properties.country,
    ].filter(Boolean).join(", ");
}

export default function LocationSearch({ onSelect }: LocationSearchProps = {}) {
    const map = useMap();
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<PhotonFeature[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const selectedLabelRef = useRef<string | null>(null);

    useEffect(() => {
        const container = searchContainerRef.current;
        if (!container) return;

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.disableScrollPropagation(container);
    }, []);

    useEffect(() => {
        // Keep the selected place in the input without searching for it again.
        if (selectedLabelRef.current === query) {
            selectedLabelRef.current = null;
            setResults([]);
            setLoading(false);
            return;
        }

        const trimmedQuery = query.trim();
        if (trimmedQuery.length < 2) {
            setResults([]);
            setError("");
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoading(true);
            setError("");

            try {
                const center = map.getCenter();
                // geocode with bias to our current position
                const response = await fetch(
                    `/api/geocode?q=${encodeURIComponent(trimmedQuery)}&limit=5` +
                    `&lat=${encodeURIComponent(center.lat)}&lon=${encodeURIComponent(center.lng)}`,
                    { signal: controller.signal }
                );

                if (!response.ok) throw new Error("Location search failed");

                const data = await response.json() as PhotonResponse;
                setResults(data.features ?? []);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setResults([]);
                    setError("Could not search for that location.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 300);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    return createPortal(
        <div
            ref={searchContainerRef}
            className="absolute right-4 top-6 z-[1000] w-72 max-w-[calc(100%-2rem)] md:right-8 md:w-80"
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
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search for a place…"
                className="h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm shadow-lg"
                aria-busy={loading}
                aria-controls="map-location-results"
            />

            {(loading || error || results.length > 0) && (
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
                                selectedLabelRef.current = labelFor(feature);
                                setQuery(selectedLabelRef.current);
                                setResults([]);
                                if (onSelect) {
                                    onSelect(feature);
                                } else {
                                    const [longitude, latitude] = feature.geometry.coordinates;
                                    map.flyTo( [latitude, longitude], Math.max(map.getZoom(), 15));
                                }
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
