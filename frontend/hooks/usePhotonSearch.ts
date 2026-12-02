import { useEffect, useRef, useState } from "react";

export interface PhotonFeature {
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

export interface MapCenter {
    lat: number;
    lng: number;
}

export function labelFor(feature: PhotonFeature): string {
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

export function usePhotonSearch(
    query: string,
    mapCenter: MapCenter | null
) {
    const [results, setResults] = useState<PhotonFeature[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const selectedLabelRef = useRef<string | null>(null);

    useEffect(() => {
        if (selectedLabelRef.current === query) {
            selectedLabelRef.current = null;
            setResults([]);
            setLoading(false);
            setError("");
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
                const centerParams = mapCenter
                    ? `&lat=${encodeURIComponent(mapCenter.lat)}&lon=${encodeURIComponent(mapCenter.lng)}`
                    : "";
                const response = await fetch(
                    `/api/geocode?q=${encodeURIComponent(trimmedQuery)}&limit=5${centerParams}`,
                    { signal: controller.signal }
                );

                if (!response.ok) throw new Error("Photon address search failed");

                const data = await response.json();
                setResults(data.features ?? []);
            } catch {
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
    }, [query, mapCenter?.lat, mapCenter?.lng]);

    const select = (
        feature: PhotonFeature,
        onSelect?: (feature: PhotonFeature) => void
    ) => {
        selectedLabelRef.current = labelFor(feature);
        setResults([]);
        setLoading(false);
        setError("");
        onSelect?.(feature);
    };

    return { results, loading, error, labelFor, select };
}
