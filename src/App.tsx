import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { CompareMatrix } from './components/CompareMatrix';
import { ExplorerMap } from './components/ExplorerMap';
import { ListingDetailDrawer } from './components/ListingDetailDrawer';
import type { SelectedPlaceResult } from './components/PlaceSearchInput';
import { ScoringWeightsPanel } from './components/ScoringWeightsPanel';
import { SidebarPanel } from './components/SidebarPanel';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import {
  computeDualRoutes,
  lookupPlaceNearPoint,
  searchNearbyAmenities,
} from './services/mapsService';
import type {
  ActiveRouteFocus,
  CandidateListing,
  LatLngPoint,
  NearbyAmenity,
  ScoreBreakdown,
  ScoringWeights,
  WorkAnchor,
} from './types/apartment';
import {
  computeListingScore,
  DEFAULT_SCORING_WEIGHTS,
} from './utils/scoring';

const API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const WorkspaceContent: React.FC<{ hasApiKey: boolean }> = ({ hasApiKey }) => {
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('map');
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('map');
  const [showTransitLayer, setShowTransitLayer] = useState<boolean>(true);
  const [pinMode, setPinMode] = useState<'none' | 'apartment' | 'work'>('none');

  const [workAnchor, setWorkAnchor] = useState<WorkAnchor | null>(null);
  const [listings, setListings] = useState<CandidateListing[]>([]);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [routeFocus, setRouteFocus] = useState<ActiveRouteFocus>({ type: 'all' });
  const [cameraTarget, setCameraTarget] = useState<{
    center: LatLngPoint;
    zoom?: number;
    nonce: number;
  } | null>(null);

  // Keep latest workAnchor ref for async closures
  const workAnchorRef = useRef<WorkAnchor | null>(workAnchor);
  workAnchorRef.current = workAnchor;

  const panTo = useCallback((center: LatLngPoint, zoom?: number) => {
    setCameraTarget((prev) => ({
      center,
      zoom,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const enrichAmenityRoutes = useCallback(
    async (
      routes: google.maps.RoutesLibrary,
      origin: LatLngPoint,
      amenities: NearbyAmenity[]
    ): Promise<NearbyAmenity[]> => {
      const topCount = Math.min(3, amenities.length);
      const enrichedTop = await Promise.all(
        amenities.slice(0, topCount).map(async (item) => ({
          ...item,
          routes: await computeDualRoutes(routes, origin, item.location),
        }))
      );
      return [...enrichedTop, ...amenities.slice(topCount)];
    },
    []
  );

  const analyzeListing = useCallback(
    async (listingId: string, origin: LatLngPoint, currentWork: WorkAnchor | null) => {
      if (!placesLib || !routesLib) return;

      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, analysisStatus: 'loading', analysisError: undefined }
            : item
        )
      );

      try {
        const [rawGyms, rawGroceries, workRoutes] = await Promise.all([
          searchNearbyAmenities(placesLib, origin, 'gym'),
          searchNearbyAmenities(placesLib, origin, 'grocery'),
          currentWork
            ? computeDualRoutes(routesLib, origin, currentWork.location)
            : Promise.resolve({ transit: null, walking: null }),
        ]);

        const [gyms, groceries] = await Promise.all([
          enrichAmenityRoutes(routesLib, origin, rawGyms),
          enrichAmenityRoutes(routesLib, origin, rawGroceries),
        ]);

        setListings((prev) =>
          prev.map((item) =>
            item.id === listingId
              ? {
                  ...item,
                  analysisStatus: 'ready',
                  workRoutes,
                  gyms,
                  groceries,
                }
              : item
          )
        );
      } catch (err) {
        setListings((prev) =>
          prev.map((item) =>
            item.id === listingId
              ? {
                  ...item,
                  analysisStatus: 'error',
                  analysisError:
                    err instanceof Error ? err.message : 'Unable to analyze neighborhood',
                }
              : item
          )
        );
      }
    },
    [placesLib, routesLib, enrichAmenityRoutes]
  );

  // Recalculate Work commute routes for all listings whenever Work anchor changes
  useEffect(() => {
    if (!routesLib) return;

    if (!workAnchor) {
      setListings((prev) =>
        prev.map((item) => ({
          ...item,
          workRoutes: { transit: null, walking: null },
        }))
      );
      return;
    }

    let cancelled = false;
    const anchorLoc = workAnchor.location;

    setListings((prev) => {
      const idsToUpdate = prev.map((l) => ({ id: l.id, location: l.location }));
      idsToUpdate.forEach(({ id, location }) => {
        void computeDualRoutes(routesLib, location, anchorLoc).then((workRoutes) => {
          if (cancelled) return;
          setListings((curr) =>
            curr.map((item) => (item.id === id ? { ...item, workRoutes } : item))
          );
        });
      });
      return prev;
    });

    return () => {
      cancelled = true;
    };
  }, [workAnchor, routesLib]);

  const handleSetWorkFromSearch = useCallback(
    (place: SelectedPlaceResult) => {
      const nextWork: WorkAnchor = {
        id: createId('work'),
        name: place.name,
        address: place.address,
        location: place.location,
        placeId: place.placeId,
      };
      setWorkAnchor(nextWork);
      setPinMode('none');
      panTo(place.location, 14);
    },
    [panTo]
  );

  const handleAddListing = useCallback(
    (
      name: string,
      address: string,
      location: LatLngPoint,
      monthlyRent: number,
      bedrooms: string,
      placeId?: string
    ) => {
      const id = createId('apt');
      const newListing: CandidateListing = {
        id,
        name,
        address,
        location,
        placeId,
        monthlyRent,
        bedrooms,
        notes: '',
        createdAt: Date.now(),
        analysisStatus: placesLib && routesLib ? 'loading' : 'idle',
        workRoutes: { transit: null, walking: null },
        gyms: [],
        groceries: [],
      };

      setListings((prev) => [newListing, ...prev]);
      setSelectedListingId(id);
      setRouteFocus({ type: 'all' });
      setPinMode('none');
      setActiveTab('map');
      setMobilePane('map');
      panTo(location, 15);

      if (placesLib && routesLib) {
        void analyzeListing(id, location, workAnchorRef.current);
      }
    },
    [placesLib, routesLib, panTo, analyzeListing]
  );

  const handleAddListingFromSearch = useCallback(
    (place: SelectedPlaceResult, monthlyRent: number, bedrooms: string) => {
      handleAddListing(
        place.name,
        place.address,
        place.location,
        monthlyRent,
        bedrooms,
        place.placeId
      );
    },
    [handleAddListing]
  );

  const handleMapCoordinatePick = useCallback(
    async (point: LatLngPoint) => {
      const mode = pinMode;
      setPinMode('none');

      if (mode === 'work') {
        const resolved = placesLib
          ? await lookupPlaceNearPoint(placesLib, point)
          : {
              name: 'Work Location',
              address: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`,
            };
        setWorkAnchor({
          id: createId('work'),
          name: resolved.name === `Pinned Apartment (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`
            ? 'Work Location'
            : resolved.name,
          address: resolved.address,
          location: point,
          placeId: resolved.placeId,
        });
        panTo(point, 14);
        return;
      }

      if (mode === 'apartment') {
        const resolved = placesLib
          ? await lookupPlaceNearPoint(placesLib, point)
          : {
              name: `Apartment (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`,
              address: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`,
            };
        handleAddListing(
          resolved.name,
          resolved.address,
          point,
          3000,
          '1 BR',
          resolved.placeId
        );
      }
    },
    [pinMode, placesLib, panTo, handleAddListing]
  );

  const handleSelectListing = useCallback(
    (id: string) => {
      setSelectedListingId(id);
      setRouteFocus({ type: 'all' });
      const target = listings.find((l) => l.id === id);
      if (target) {
        panTo(target.location, 15);
      }
    },
    [listings, panTo]
  );

  const handleUpdateListing = useCallback(
    (
      id: string,
      patch: Partial<Pick<CandidateListing, 'name' | 'monthlyRent' | 'bedrooms' | 'notes'>>
    ) => {
      setListings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const handleDeleteListing = useCallback(
    (id: string) => {
      setListings((prev) => prev.filter((item) => item.id !== id));
      setSelectedListingId((curr) => (curr === id ? null : curr));
    },
    []
  );

  const handleRefreshListing = useCallback(
    (id: string) => {
      const target = listings.find((l) => l.id === id);
      if (target) {
        void analyzeListing(id, target.location, workAnchorRef.current);
      }
    },
    [listings, analyzeListing]
  );

  const scoresById = useMemo(() => {
    const map: Record<string, ScoreBreakdown> = {};
    for (const listing of listings) {
      map[listing.id] = computeListingScore(listing, workAnchor, weights);
    }
    return map;
  }, [listings, workAnchor, weights]);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedListingId) ?? null,
    [listings, selectedListingId]
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        showTransitLayer={showTransitLayer}
        onToggleTransitLayer={() => setShowTransitLayer((v) => !v)}
        pinMode={pinMode}
        onTogglePinApartment={() => {
          setActiveTab('map');
          setMobilePane('map');
          setPinMode((m) => (m === 'apartment' ? 'none' : 'apartment'));
        }}
      />

      {/* Compact Mobile Switcher (<= 44px height) */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-1.5 md:hidden">
        <div className="flex items-center gap-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveTab('map');
              setMobilePane('map');
            }}
            className={`rounded-md px-2.5 py-1.5 ${
              activeTab === 'map' && mobilePane === 'map'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('map');
              setMobilePane('list');
            }}
            className={`rounded-md px-2.5 py-1.5 ${
              activeTab === 'map' && mobilePane === 'list'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600'
            }`}
          >
            Listings ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`rounded-md px-2.5 py-1.5 ${
              activeTab === 'compare' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Compare
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('weights')}
            className={`rounded-md px-2.5 py-1.5 ${
              activeTab === 'weights' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Weights
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex min-h-0 flex-1 overflow-hidden">
        {activeTab === 'compare' && (
          <CompareMatrix
            listings={listings}
            scoresById={scoresById}
            workAnchor={workAnchor}
            onInspectOnMap={(id) => {
              setActiveTab('map');
              setMobilePane('map');
              handleSelectListing(id);
            }}
            onDeleteListing={handleDeleteListing}
            onStartPinning={() => {
              setActiveTab('map');
              setMobilePane('map');
              setPinMode('apartment');
            }}
          />
        )}

        {activeTab === 'weights' && (
          <ScoringWeightsPanel
            weights={weights}
            onChangeWeights={setWeights}
            onBackToMap={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'map' && (
          <div className="flex min-h-0 w-full flex-1">
            <div
              className={`${
                mobilePane === 'list' ? 'flex w-full' : 'hidden'
              } md:flex md:w-auto min-h-0`}
            >
              <SidebarPanel
                workAnchor={workAnchor}
                onSetWorkFromSearch={handleSetWorkFromSearch}
                onClearWork={() => setWorkAnchor(null)}
                pinMode={pinMode}
                onTogglePinWork={() => {
                  setMobilePane('map');
                  setPinMode((m) => (m === 'work' ? 'none' : 'work'));
                }}
                onTogglePinApartment={() => {
                  setMobilePane('map');
                  setPinMode((m) => (m === 'apartment' ? 'none' : 'apartment'));
                }}
                onAddListingFromSearch={handleAddListingFromSearch}
                listings={listings}
                scoresById={scoresById}
                selectedListingId={selectedListingId}
                onSelectListing={(id) => {
                  setMobilePane('map');
                  handleSelectListing(id);
                }}
                onDeleteListing={handleDeleteListing}
                onRefreshListing={handleRefreshListing}
              />
            </div>

            <div
              className={`${
                mobilePane === 'map' ? 'flex' : 'hidden'
              } md:flex relative min-h-0 flex-1`}
            >
              <ExplorerMap
                hasApiKey={hasApiKey}
                workAnchor={workAnchor}
                listings={listings}
                scoresById={scoresById}
                selectedListingId={selectedListingId}
                onSelectListing={handleSelectListing}
                pinMode={pinMode}
                onMapCoordinatePick={(pt) => void handleMapCoordinatePick(pt)}
                showTransitLayer={showTransitLayer}
                routeFocus={routeFocus}
                onChangeRouteFocus={setRouteFocus}
                cameraTarget={cameraTarget}
              />
            </div>

            {selectedListing && scoresById[selectedListing.id] && (
              <div className="hidden xl:flex min-h-0">
                <ListingDetailDrawer
                  listing={selectedListing}
                  breakdown={scoresById[selectedListing.id]}
                  weights={weights}
                  workAnchor={workAnchor}
                  routeFocus={routeFocus}
                  onChangeRouteFocus={setRouteFocus}
                  onUpdateListing={handleUpdateListing}
                  onRefreshListing={handleRefreshListing}
                  onClose={() => setSelectedListingId(null)}
                />
              </div>
            )}

            {/* Overlay detail drawer for screens narrower than xl */}
            {selectedListing && scoresById[selectedListing.id] && mobilePane === 'map' && (
              <div className="fixed inset-y-14 right-0 z-30 flex w-full max-w-[390px] shadow-xl xl:hidden">
                <ListingDetailDrawer
                  listing={selectedListing}
                  breakdown={scoresById[selectedListing.id]}
                  weights={weights}
                  workAnchor={workAnchor}
                  routeFocus={routeFocus}
                  onChangeRouteFocus={setRouteFocus}
                  onUpdateListing={handleUpdateListing}
                  onRefreshListing={handleRefreshListing}
                  onClose={() => setSelectedListingId(null)}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default function App() {
  const hasApiKey = Boolean(API_KEY);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <APIProvider
        apiKey={API_KEY}
        libraries={['places', 'routes', 'marker']}
        language="en"
        region="US"
      >
        <div className="min-h-0 flex-1">
          <WorkspaceContent hasApiKey={hasApiKey} />
        </div>
      </APIProvider>
    </div>
  );
}
