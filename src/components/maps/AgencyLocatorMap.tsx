/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Search, X } from 'lucide-react';

interface HubLocation {
  id: string;
  name: string;
  region: string;
  focus: string;
  position: { lat: number; lng: number };
}

const SERVICE_HUBS: HubLocation[] = [
  {
    id: 'ncr',
    name: 'NEEVEX India Growth Hub',
    region: 'Delhi NCR, India',
    focus: 'SEO, Performance Marketing & Web Engineering',
    position: { lat: 28.6139, lng: 77.209 },
  },
  {
    id: 'blr',
    name: 'NEEVEX Tech & SaaS Desk',
    region: 'Bengaluru, India',
    focus: 'Full-Stack Platforms & Product Growth',
    position: { lat: 12.9716, lng: 77.5946 },
  },
  {
    id: 'bom',
    name: 'NEEVEX Commerce & Brand Desk',
    region: 'Mumbai, India',
    focus: 'E-Commerce Meta Ads & Brand Creative',
    position: { lat: 19.076, lng: 72.8777 },
  },
  {
    id: 'ldn',
    name: 'EMEA Client Strategy',
    region: 'London, United Kingdom',
    focus: 'B2B Search & International Campaigns',
    position: { lat: 51.5072, lng: -0.1276 },
  },
  {
    id: 'sf',
    name: 'North America Advisory',
    region: 'San Francisco, USA',
    focus: 'Startup Launch & Conversion Systems',
    position: { lat: 37.7749, lng: -122.4194 },
  },
];

function HubMarker({
  hub,
  isSelected,
  onSelect,
}: {
  hub: HubLocation;
  isSelected: boolean;
  onSelect: (hub: HubLocation, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={hub.position}
      title={hub.name}
      onClick={() => onSelect(hub, marker)}
    >
      <Pin
        background={isSelected ? '#805AD5' : '#4263EB'}
        borderColor={isSelected ? '#553C9A' : '#10172A'}
        glyphColor="#FFFFFF"
      />
    </AdvancedMarker>
  );
}

function PlacesSearchControl({
  onPlaceChosen,
}: {
  onPlaceChosen: (place: {
    name: string;
    address: string;
    position: { lat: number; lng: number };
  }) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!placesLib || !query.trim()) {
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        setSearching(true);
        const res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query.trim(),
          sessionToken: sessionTokenRef.current,
        });
        setSuggestions(res.suggestions.slice(0, 5));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [placesLib, query]);

  const handleSelect = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (loc && map) {
          if (place.viewport) {
            map.fitBounds(place.viewport);
          } else {
            map.panTo({ lat: loc.lat(), lng: loc.lng() });
            map.setZoom(12);
          }
          onPlaceChosen({
            name: place.displayName || suggestion.placePrediction.text.text,
            address: place.formattedAddress || '',
            position: { lat: loc.lat(), lng: loc.lng() },
          });
        }
        setQuery('');
        setSuggestions([]);
        sessionTokenRef.current = null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    },
    [map, onPlaceChosen]
  );

  return (
    <div className="relative w-full max-w-md">
      <div className="flex items-center bg-white border border-slate-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-[#4263EB]">
        <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any city or target market..."
          aria-label="Search market location on Google Maps"
          className="w-full text-sm text-[#10172A] bg-transparent focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
            }}
            className="text-slate-400 hover:text-slate-600 p-0.5"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {searching && (
        <div className="mt-1 px-3 py-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-lg shadow-sm">
          Searching places...
        </div>
      )}

      {!searching && suggestions.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
          {suggestions.map((s, idx) => (
            <li key={idx}>
              <button
                type="button"
                onClick={() => void handleSelect(s)}
                className="w-full text-left px-3.5 py-2.5 text-sm text-[#10172A] hover:bg-[#F5F7FB] transition-colors flex items-start gap-2"
              >
                <MapPin className="w-4 h-4 text-[#4263EB] shrink-0 mt-0.5" />
                <span>{s.placePrediction?.text.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function InteractiveMapInner() {
  const status = useApiLoadingStatus();
  const map = useMap();
  const [selectedHub, setSelectedHub] = useState<HubLocation | null>(SERVICE_HUBS[0]);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [customPlace, setCustomPlace] = useState<{
    name: string;
    address: string;
    position: { lat: number; lng: number };
  } | null>(null);

  const handleHubFocus = (hub: HubLocation) => {
    setSelectedHub(hub);
    setCustomPlace(null);
    if (map) {
      map.panTo(hub.position);
      map.setZoom(10);
    }
  };

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="h-[420px] rounded-xl border border-slate-200 bg-[#F5F7FB] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-[#4263EB] mb-3" />
        <h3 className="font-display text-lg font-bold text-[#10172A]">
          Google Maps Preview Unavailable
        </h3>
        <p className="mt-2 text-sm text-slate-600 max-w-md">
          The Maps JavaScript API could not load with the current configuration or quota limit. Regional service hubs remain active across Delhi NCR, Bengaluru, Mumbai, London, and San Francisco.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <PlacesSearchControl
          onPlaceChosen={(place) => {
            setCustomPlace(place);
            setSelectedHub(null);
            setSelectedMarker(null);
          }}
        />
        <div className="flex flex-wrap gap-2">
          {SERVICE_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              onClick={() => handleHubFocus(hub)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedHub?.id === hub.id
                  ? 'bg-[#10172A] text-white border-[#10172A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F5F7FB]'
              }`}
            >
              {hub.region.split(',')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full h-[420px] rounded-xl overflow-hidden border border-slate-200 shadow-xs">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={SERVICE_HUBS[0].position}
          defaultZoom={4}
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          {SERVICE_HUBS.map((hub) => (
            <HubMarker
              key={hub.id}
              hub={hub}
              isSelected={selectedHub?.id === hub.id}
              onSelect={(chosen, markerEl) => {
                setSelectedHub(chosen);
                setSelectedMarker(markerEl);
                setCustomPlace(null);
              }}
            />
          ))}

          {customPlace && (
            <AdvancedMarker position={customPlace.position} title={customPlace.name}>
              <Pin background="#16A34A" borderColor="#14532D" glyphColor="#FFFFFF" />
            </AdvancedMarker>
          )}

          {selectedHub && selectedMarker && (
            <InfoWindow
              anchor={selectedMarker}
              onCloseClick={() => {
                setSelectedHub(null);
                setSelectedMarker(null);
              }}
            >
              <div className="p-1 max-w-xs">
                <p className="font-display font-bold text-sm text-[#10172A]">
                  {selectedHub.name}
                </p>
                <p className="text-xs text-[#4263EB] font-medium mt-0.5">
                  {selectedHub.region}
                </p>
                <p className="text-xs text-slate-600 mt-1">{selectedHub.focus}</p>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>

      {customPlace && (
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F5F7FB] border border-slate-200">
          <div className="flex items-start gap-3">
            <Navigation className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-bold text-[#10172A]">
                {customPlace.name}
              </p>
              {customPlace.address && (
                <p className="text-xs text-slate-600 mt-0.5">{customPlace.address}</p>
              )}
            </div>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {customPlace.position.lat.toFixed(4)}, {customPlace.position.lng.toFixed(4)}
          </span>
        </div>
      )}
    </div>
  );
}

export function AgencyLocatorMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!apiKey) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-8">
        <div className="flex items-start gap-3">
          <MapPin className="w-6 h-6 text-[#4263EB] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-lg font-bold text-[#10172A]">
              Global Strategy & Regional Service Hubs
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
              NEEVEX supports clients across India, EMEA, and North America. Configure{' '}
              <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">
                VITE_GOOGLE_MAPS_API_KEY
              </code>{' '}
              in your environment to enable the live interactive Google Maps & Places market explorer.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SERVICE_HUBS.map((hub) => (
                <div
                  key={hub.id}
                  className="bg-white border border-slate-200 rounded-lg p-3.5"
                >
                  <p className="font-display text-sm font-bold text-[#10172A]">
                    {hub.name}
                  </p>
                  <p className="text-xs font-medium text-[#4263EB] mt-0.5">{hub.region}</p>
                  <p className="text-xs text-slate-600 mt-1">{hub.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker', 'places']}
    >
      <InteractiveMapInner />
    </APIProvider>
  );
}
