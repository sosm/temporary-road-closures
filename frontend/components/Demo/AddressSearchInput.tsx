import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { labelFor, PhotonFeature, usePhotonSearch } from "@/hooks/usePhotonSearch";

interface AddressSearchInputProps {
    id: string;
    hint: string;
    value: string;
    mapCenter: { lat: number; lng: number } | null;
    onChange: (value: string) => void;
    onSelect: (feature: PhotonFeature) => void;
}

export default function AddressSearchInput({
    id,
    hint,
    value,
    mapCenter,
    onChange,
    onSelect,
}: AddressSearchInputProps) {
    const { results, loading, error, select } = usePhotonSearch(
        value,
        mapCenter
    );

    return (
        <div className="relative">
            <Input
                id={id}
                value={value}
                onChange={(event) => onChange(event.target.value)}
		placeholder={hint}
                aria-expanded={results.length > 0}
                aria-controls={`${id}-results`}
                autoComplete="off"
            />

           {(loading || error || results.length > 0) && (
                <div
                    id={`${id}-results`}
                    className="mt-1 overflow-hidden rounded-lg border bg-white shadow-lg"
                    role="listbox"
                    aria-label="Address search results"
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
	     	    {results.map((feature) => {
                        const [lng, lat] = feature.geometry.coordinates;

                        return (
                            <li key={`${lng}-${lat}`}>
                                <button
                                    type="button"
                                    role="option"
				    aria-selected="false"
                                    className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
                                    onClick={() => {
                                        select(feature, (selectedFeature) => {
                                            onChange(labelFor(selectedFeature));
                                            onSelect(selectedFeature);
                                        });
                                    }}
                                >
                                    {labelFor(feature)}
                                </button>
                            </li>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
