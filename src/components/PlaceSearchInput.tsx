import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, Search, X } from 'lucide-react';
import { notifyIfQuotaError } from '../services/mapsService';
import type { LatLngPoint } from '../types/apartment';

export interface SelectedPlaceResult {
  name: string;
  address: string;
  location: LatLngPoint;
  placeId?: string;
  viewport?: google.maps.LatLngBounds | null;
}

interface PlaceSearchInputProps {
  placeholder: string;
  onPlaceSelect: (place: SelectedPlaceResult) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export const PlaceSearchInput: React.FC<PlaceSearchInputProps> = ({
  placeholder,
  onPlaceSelect,
  disabled = false,
  ariaLabel,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!placesLib || !query.trim()) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        setIsLoading(true);
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }

        const bounds = map?.getBounds();
        const request: google.maps.places.AutocompleteRequest = {
          input: query.trim(),
          sessionToken: sessionTokenRef.current,
          ...(bounds ? { locationBias: bounds.toJSON() } : {}),
        };

        const response = await AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!cancelled) {
          setSuggestions(response.suggestions || []);
          setIsOpen(true);
        }
      } catch (err) {
        notifyIfQuotaError(err);
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, map, query]);

  const handleSelect = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;

    try {
      setIsLoading(true);
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport'],
      });

      if (place.location) {
        onPlaceSelect({
          name:
            place.displayName ||
            suggestion.placePrediction.mainText?.text ||
            place.formattedAddress ||
            'Selected location',
          address:
            place.formattedAddress ||
            suggestion.placePrediction.text.text ||
            '',
          location: {
            lat: place.location.lat(),
            lng: place.location.lng(),
          },
          placeId: place.id,
          viewport: place.viewport ?? null,
        });
      }

      setQuery('');
      resetSession();
    } catch (err) {
      notifyIfQuotaError(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          disabled={disabled || !placesLib}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          aria-label={ariaLabel || placeholder}
          placeholder={placesLib ? placeholder : 'Loading Places search...'}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 disabled:bg-slate-50 disabled:text-slate-400"
        />
        {isLoading ? (
          <Loader2 className="absolute right-2.5 h-4 w-4 animate-spin text-slate-400" />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setIsOpen(false);
              }}
              aria-label="Clear search"
              className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {suggestions.map((suggestion, idx) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            const mainText = pred.mainText?.text || pred.text.text;
            const secondaryText = pred.secondaryText?.text || '';
            return (
              <li key={`${pred.placeId || idx}`}>
                <button
                  type="button"
                  onClick={() => void handleSelect(suggestion)}
                  className="flex w-full flex-col px-3 py-2 text-left transition-colors hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                >
                  <span className="truncate text-sm font-medium text-slate-900">
                    {mainText}
                  </span>
                  {secondaryText && (
                    <span className="truncate text-xs text-slate-500">
                      {secondaryText}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
