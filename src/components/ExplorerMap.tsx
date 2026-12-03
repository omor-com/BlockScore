import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  MapControl,
  ControlPosition,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Briefcase, Compass, Dumbbell, ExternalLink, MapPin, Navigation, ShoppingCart, Train } from 'lucide-react';
import type {
  ActiveRouteFocus,
  CandidateListing,
  LatLngPoint,
  NearbyAmenity,
  ScoreBreakdown,
  WorkAnchor,
} from '../types/apartment';
import { formatDistance, formatDurationMinutes } from '../utils/scoring';

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

const CITY_PRESETS: Array<{ label: string; center: LatLngPoint; zoom: number }> = [
  { label: 'New York', center: { lat: 40.742, lng: -73.989 }, zoom: 13 },
  { label: 'San Francisco', center: { lat: 37.7749, lng: -122.4194 }, zoom: 13 },
  { label: 'Chicago', center: { lat: 41.885, lng: -87.632 }, zoom: 13 },
  { label: 'Seattle', center: { lat: 47.614, lng: -122.336 }, zoom: 13 },
  { label: 'Boston', center: { lat: 42.355, lng: -71.065 }, zoom: 13 },
  { label: 'London', center: { lat: 51.515, lng: -0.118 }, zoom: 13 },
];

interface ExplorerMapProps {
  hasApiKey: boolean;
  workAnchor: WorkAnchor | null;
  listings: CandidateListing[];
  scoresById: Record<string, ScoreBreakdown>;
  selectedListingId: string | null;
  onSelectListing: (id: string) => void;
  pinMode: 'none' | 'apartment' | 'work';
  onMapCoordinatePick: (point: LatLngPoint) => void;
  showTransitLayer: boolean;
  routeFocus: ActiveRouteFocus;
  onChangeRouteFocus: (focus: ActiveRouteFocus) => void;
  cameraTarget: { center: LatLngPoint; zoom?: number; nonce: number } | null;
}

const TransitLayerController: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const layerRef = useRef<google.maps.TransitLayer | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!layerRef.current) {
      layerRef.current = new mapsLib.TransitLayer();
    }
    layerRef.current.setMap(enabled ? map : null);
    return () => {
      layerRef.current?.setMap(null);
    };
  }, [map, mapsLib, enabled]);

  return null;
};

const CameraController: React.FC<{
  target: { center: LatLngPoint; zoom?: number; nonce: number } | null;
}> = ({ target }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !target) return;
    map.panTo(target.center);
    if (typeof target.zoom === 'number') {
      map.setZoom(target.zoom);
    }
  }, [map, target]);

  return null;
};

const RoutePolylinesOverlay: React.FC<{
  listing: CandidateListing | null;
  workAnchor: WorkAnchor | null;
  routeFocus: ActiveRouteFocus;
}> = ({ listing, workAnchor, routeFocus }) => {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!map || !listing) return;

    const specs: Array<{ path: LatLngPoint[]; color: string; dashed?: boolean; weight: number; zIndex: number }> = [];

    const addPath = (
      path: LatLngPoint[] | undefined,
      color: string,
      dashed: boolean,
      weight: number,
      zIndex: number
    ) => {
      if (!path || path.length < 2) return;
      specs.push({ path, color, dashed, weight, zIndex });
    };

    if (routeFocus.type === 'all') {
      if (workAnchor) {
        addPath(listing.workRoutes.transit?.path, '#2563EB', false, 5, 30);
        addPath(listing.workRoutes.walking?.path, '#059669', true, 4, 25);
      }
      const nearestGym = listing.gyms[0];
      if (nearestGym?.routes?.walking?.path?.length) {
        addPath(nearestGym.routes.walking.path, '#7C3AED', true, 4, 20);
      }
      const nearestGrocery = listing.groceries[0];
      if (nearestGrocery?.routes?.walking?.path?.length) {
        addPath(nearestGrocery.routes.walking.path, '#D97706', true, 4, 20);
      }
    } else if (routeFocus.type === 'work' && workAnchor) {
      const metric =
        routeFocus.mode === 'TRANSIT'
          ? listing.workRoutes.transit
          : listing.workRoutes.walking;
      addPath(
        metric?.path,
        routeFocus.mode === 'TRANSIT' ? '#2563EB' : '#059669',
        routeFocus.mode === 'WALKING',
        5,
        40
      );
    } else if (routeFocus.type === 'amenity') {
      const list = routeFocus.category === 'gym' ? listing.gyms : listing.groceries;
      const targetAmenity = list.find((a) => a.id === routeFocus.amenityId) || list[0];
      const metric =
        routeFocus.mode === 'TRANSIT'
          ? targetAmenity?.routes?.transit
          : targetAmenity?.routes?.walking;
      const color = routeFocus.category === 'gym' ? '#7C3AED' : '#D97706';
      addPath(metric?.path, color, routeFocus.mode === 'WALKING', 5, 40);
    }

    const created = specs.map((spec) => {
      const polylineOptions: google.maps.PolylineOptions = {
        path: spec.path,
        geodesic: true,
        strokeColor: spec.color,
        strokeOpacity: spec.dashed ? 0 : 0.88,
        strokeWeight: spec.weight,
        zIndex: spec.zIndex,
        map,
        ...(spec.dashed
          ? {
              icons: [
                {
                  icon: {
                    path: 'M 0,-1 0,1',
                    strokeOpacity: 0.9,
                    strokeColor: spec.color,
                    scale: 3,
                  },
                  offset: '0',
                  repeat: '12px',
                },
              ],
            }
          : {}),
      };
      return new google.maps.Polyline(polylineOptions);
    });

    polylinesRef.current = created;

    return () => {
      created.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, listing, workAnchor, routeFocus]);

  return null;
};

interface AmenityMarkerProps {
  amenity: NearbyAmenity;
  isSelected: boolean;
  onSelect: (amenity: NearbyAmenity, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}

const AmenityMarker: React.FC<AmenityMarkerProps> = ({ amenity, onSelect }) => {
  const [markerInstance, setMarkerInstance] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const isGym = amenity.category === 'gym';

  return (
    <AdvancedMarker
      ref={setMarkerInstance}
      position={amenity.location}
      title={amenity.name}
      zIndex={20}
      onClick={() => onSelect(amenity, markerInstance)}
    >
      <div
        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform hover:scale-110 ${
          isGym ? 'bg-violet-600 text-white' : 'bg-amber-600 text-white'
        }`}
      >
        {isGym ? <Dumbbell className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
      </div>
    </AdvancedMarker>
  );
};

export const ExplorerMap: React.FC<ExplorerMapProps> = ({
  hasApiKey,
  workAnchor,
  listings,
  scoresById,
  selectedListingId,
  onSelectListing,
  pinMode,
  onMapCoordinatePick,
  showTransitLayer,
  routeFocus,
  onChangeRouteFocus,
  cameraTarget,
}) => {
  const loadingStatus = useApiLoadingStatus();
  const map = useMap();

  const [activeAmenityInfo, setActiveAmenityInfo] = useState<{
    amenity: NearbyAmenity;
    anchor: google.maps.marker.AdvancedMarkerElement;
  } | null>(null);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedListingId) ?? null,
    [listings, selectedListingId]
  );

  // Close amenity popup when switching apartments
  useEffect(() => {
    setActiveAmenityInfo(null);
  }, [selectedListingId]);

  const rankedIds = useMemo(() => {
    const sorted = [...listings].sort(
      (a, b) => (scoresById[b.id]?.total ?? 0) - (scoresById[a.id]?.total ?? 0)
    );
    const ranks: Record<string, number> = {};
    sorted.forEach((item, index) => {
      ranks[item.id] = index + 1;
    });
    return ranks;
  }, [listings, scoresById]);

  const handleCityJump = (label: string) => {
    const preset = CITY_PRESETS.find((c) => c.label === label);
    if (preset && map) {
      map.panTo(preset.center);
      map.setZoom(preset.zoom);
    }
  };

  if (!hasApiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 p-8">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <Compass className="mx-auto mb-3 h-8 w-8 text-slate-400" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Google Maps API Key Required
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Configure <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> in your environment with Maps JavaScript API, Places API (New), and Routes API enabled to load the interactive neighborhood explorer.
          </p>
        </div>
      </div>
    );
  }

  const hasLoadError =
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <div className={`relative h-full w-full ${pinMode !== 'none' ? 'cursor-crosshair' : ''}`}>
      {hasLoadError && (
        <div className="absolute inset-x-4 top-4 z-30 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 shadow-sm">
          Unable to load Google Maps. Verify your API key configuration and enabled APIs (Maps JavaScript, Places New, Routes).
        </div>
      )}

      <GoogleMap
        defaultCenter={{ lat: 40.742, lng: -73.989 }}
        defaultZoom={13}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        mapTypeControl={false}
        fullscreenControl={false}
        streetViewControl={true}
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        className="h-full w-full"
        onClick={(ev) => {
          if (pinMode === 'none') {
            setActiveAmenityInfo(null);
            return;
          }
          const latLng = ev.detail.latLng;
          if (latLng) {
            onMapCoordinatePick({ lat: latLng.lat, lng: latLng.lng });
          }
        }}
      >
        <TransitLayerController enabled={showTransitLayer} />
        <CameraController target={cameraTarget} />
        <RoutePolylinesOverlay
          listing={selectedListing}
          workAnchor={workAnchor}
          routeFocus={routeFocus}
        />

        {/* Top-left quick city jump & pinning indicator */}
        <MapControl position={ControlPosition.TOP_LEFT}>
          <div className="m-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur">
              <Navigation className="h-3.5 w-3.5 text-slate-500" />
              <label htmlFor="city-jump-select" className="sr-only">
                Jump to city
              </label>
              <select
                id="city-jump-select"
                defaultValue="New York"
                onChange={(e) => handleCityJump(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
              >
                {CITY_PRESETS.map((city) => (
                  <option key={city.label} value={city.label}>
                    {city.label}
                  </option>
                ))}
              </select>
            </div>

            {pinMode !== 'none' && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 shadow-sm">
                <MapPin className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {pinMode === 'work'
                    ? 'Click on the map to place your Work location'
                    : 'Click on the map to pin a candidate apartment'}
                </span>
              </div>
            )}
          </div>
        </MapControl>

        {/* Bottom-center route filter controls when a listing is active */}
        {selectedListing && (
          <MapControl position={ControlPosition.BOTTOM_CENTER}>
            <div className="mb-4 flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur">
              <button
                type="button"
                onClick={() => onChangeRouteFocus({ type: 'all' })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  routeFocus.type === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                All Routes
              </button>
              {workAnchor && (
                <>
                  <button
                    type="button"
                    onClick={() => onChangeRouteFocus({ type: 'work', mode: 'TRANSIT' })}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      routeFocus.type === 'work' && routeFocus.mode === 'TRANSIT'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Train className="h-3 w-3" />
                    Work Transit
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRouteFocus({ type: 'work', mode: 'WALKING' })}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      routeFocus.type === 'work' && routeFocus.mode === 'WALKING'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    Work Walk
                  </button>
                </>
              )}
              {selectedListing.gyms[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeRouteFocus({
                      type: 'amenity',
                      category: 'gym',
                      amenityId: selectedListing.gyms[0].id,
                      mode: 'WALKING',
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    routeFocus.type === 'amenity' && routeFocus.category === 'gym'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Dumbbell className="h-3 w-3" />
                  Nearest Gym
                </button>
              )}
              {selectedListing.groceries[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeRouteFocus({
                      type: 'amenity',
                      category: 'grocery',
                      amenityId: selectedListing.groceries[0].id,
                      mode: 'WALKING',
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    routeFocus.type === 'amenity' && routeFocus.category === 'grocery'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <ShoppingCart className="h-3 w-3" />
                  Nearest Grocery
                </button>
              )}
            </div>
          </MapControl>
        )}

        {/* Work / Office Anchor Marker */}
        {workAnchor && (
          <AdvancedMarker
            position={workAnchor.location}
            title={`Work: ${workAnchor.name}`}
            zIndex={45}
          >
            <div className="flex items-center gap-1.5 rounded-lg border-2 border-white bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white shadow-lg">
              <Briefcase className="h-3.5 w-3.5" />
              <span className="max-w-[120px] truncate">{workAnchor.name}</span>
            </div>
          </AdvancedMarker>
        )}

        {/* Candidate Apartment Markers */}
        {listings.map((listing) => {
          const score = scoresById[listing.id]?.total ?? 0;
          const rank = rankedIds[listing.id] ?? 1;
          const isSelected = listing.id === selectedListingId;

          return (
            <AdvancedMarker
              key={listing.id}
              position={listing.location}
              title={listing.name}
              zIndex={isSelected ? 50 : 35}
              onClick={() => onSelectListing(listing.id)}
            >
              <div
                className={`flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 shadow-md transition-transform ${
                  isSelected
                    ? 'scale-110 border-slate-900 bg-slate-900 text-white'
                    : 'border-white bg-white text-slate-900 hover:scale-105'
                }`}
              >
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isSelected
                      ? 'text-emerald-400'
                      : score >= 80
                        ? 'text-emerald-700'
                        : score >= 60
                          ? 'text-amber-700'
                          : 'text-rose-700'
                  }`}
                >
                  {listing.analysisStatus === 'ready' ? score : '…'}
                </span>
                <span className="text-[11px] opacity-40">|</span>
                <span className="max-w-[110px] truncate text-xs font-medium">
                  #{rank} {listing.name}
                </span>
              </div>
            </AdvancedMarker>
          );
        })}

        {/* Nearby Gyms & Grocery Stores for the selected listing */}
        {selectedListing?.gyms.map((gym) => (
          <AmenityMarker
            key={gym.id}
            amenity={gym}
            isSelected={activeAmenityInfo?.amenity.id === gym.id}
            onSelect={(amenity, marker) => {
              if (marker) setActiveAmenityInfo({ amenity, anchor: marker });
            }}
          />
        ))}

        {selectedListing?.groceries.map((grocery) => (
          <AmenityMarker
            key={grocery.id}
            amenity={grocery}
            isSelected={activeAmenityInfo?.amenity.id === grocery.id}
            onSelect={(amenity, marker) => {
              if (marker) setActiveAmenityInfo({ amenity, anchor: marker });
            }}
          />
        ))}

        {/* Amenity InfoWindow */}
        {activeAmenityInfo && (
          <InfoWindow
            anchor={activeAmenityInfo.anchor}
            onCloseClick={() => setActiveAmenityInfo(null)}
          >
            <div className="max-w-[240px] space-y-1.5 p-1 text-slate-900">
              <div className="text-xs font-medium text-slate-500">
                {activeAmenityInfo.amenity.category === 'gym' ? 'Gym / Fitness' : 'Grocery Store'}
              </div>
              <div className="text-sm font-semibold leading-snug">
                {activeAmenityInfo.amenity.name}
              </div>
              {activeAmenityInfo.amenity.address && (
                <div className="text-xs text-slate-600">{activeAmenityInfo.amenity.address}</div>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-xs text-slate-700 tabular-nums">
                {activeAmenityInfo.amenity.routes?.walking && (
                  <span>
                    Walk {formatDurationMinutes(activeAmenityInfo.amenity.routes.walking.durationMinutes)} ·{' '}
                    {formatDistance(activeAmenityInfo.amenity.routes.walking.distanceMeters)}
                  </span>
                )}
                {activeAmenityInfo.amenity.routes?.transit?.durationMinutes && (
                  <span>
                    Transit {formatDurationMinutes(activeAmenityInfo.amenity.routes.transit.durationMinutes)}
                  </span>
                )}
              </div>
              {activeAmenityInfo.amenity.rating && (
                <div className="text-xs text-slate-600 tabular-nums">
                  Rating {activeAmenityInfo.amenity.rating.toFixed(1)}
                  {activeAmenityInfo.amenity.userRatingCount
                    ? ` (${activeAmenityInfo.amenity.userRatingCount.toLocaleString()} reviews)`
                    : ''}
                </div>
              )}
              {activeAmenityInfo.amenity.googleMapsURI && (
                <a
                  href={activeAmenityInfo.amenity.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {/* Hidden Pin import reference check — keep Pin available for optional fallback */}
      <span className="hidden" aria-hidden="true">
        {typeof Pin}
      </span>
    </div>
  );
};
