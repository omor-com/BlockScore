import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  ChevronRight,
  Dumbbell,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Train,
  Footprints,
} from 'lucide-react';
import type {
  CandidateListing,
  ScoreBreakdown,
  WorkAnchor,
} from '../types/apartment';
import {
  formatCurrency,
  formatDistance,
  formatDurationMinutes,
  getScoreTone,
} from '../utils/scoring';
import { PlaceSearchInput, type SelectedPlaceResult } from './PlaceSearchInput';

interface SidebarPanelProps {
  workAnchor: WorkAnchor | null;
  onSetWorkFromSearch: (place: SelectedPlaceResult) => void;
  onClearWork: () => void;
  pinMode: 'none' | 'apartment' | 'work';
  onTogglePinWork: () => void;
  onTogglePinApartment: () => void;
  onAddListingFromSearch: (
    place: SelectedPlaceResult,
    monthlyRent: number,
    bedrooms: string
  ) => void;
  listings: CandidateListing[];
  scoresById: Record<string, ScoreBreakdown>;
  selectedListingId: string | null;
  onSelectListing: (id: string) => void;
  onDeleteListing: (id: string) => void;
  onRefreshListing: (id: string) => void;
}

export const SidebarPanel: React.FC<SidebarPanelProps> = ({
  workAnchor,
  onSetWorkFromSearch,
  onClearWork,
  pinMode,
  onTogglePinWork,
  onTogglePinApartment,
  onAddListingFromSearch,
  listings,
  scoresById,
  selectedListingId,
  onSelectListing,
  onDeleteListing,
  onRefreshListing,
}) => {
  const [sortBy, setSortBy] = useState<'score' | 'rent' | 'commute'>('score');
  const [draftRent, setDraftRent] = useState<string>('3000');
  const [draftBeds, setDraftBeds] = useState<string>('1 BR');

  const sortedListings = useMemo(() => {
    const copy = [...listings];
    copy.sort((a, b) => {
      if (sortBy === 'rent') {
        return (a.monthlyRent || Number.MAX_SAFE_INTEGER) - (b.monthlyRent || Number.MAX_SAFE_INTEGER);
      }
      if (sortBy === 'commute') {
        const aMin = scoresById[a.id]?.bestWorkMinutes ?? Number.MAX_SAFE_INTEGER;
        const bMin = scoresById[b.id]?.bestWorkMinutes ?? Number.MAX_SAFE_INTEGER;
        return aMin - bMin;
      }
      return (scoresById[b.id]?.total ?? 0) - (scoresById[a.id]?.total ?? 0);
    });
    return copy;
  }, [listings, scoresById, sortBy]);

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white lg:w-[400px] lg:shrink-0">
      {/* Section 1: Work / Office Anchor */}
      <div className="border-b border-slate-200 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Briefcase className="h-3.5 w-3.5 text-blue-600" />
            <span>Work or Campus Anchor</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePinWork}
              className={`text-xs font-medium transition-colors ${
                pinMode === 'work'
                  ? 'text-amber-700 underline'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {pinMode === 'work' ? 'Cancel map pick' : 'Pick on map'}
            </button>
            {workAnchor && (
              <button
                type="button"
                onClick={onClearWork}
                className="text-xs font-medium text-slate-400 hover:text-rose-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <PlaceSearchInput
          placeholder={workAnchor ? 'Change work address...' : 'Search work address or neighborhood...'}
          onPlaceSelect={onSetWorkFromSearch}
          ariaLabel="Search work location"
        />

        {workAnchor ? (
          <div className="mt-2.5 flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-slate-900">
                {workAnchor.name}
              </div>
              {workAnchor.address && (
                <div className="truncate text-xs text-slate-500">
                  {workAnchor.address}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Set your workplace to include real transit and walking commute times in every apartment score.
          </p>
        )}
      </div>

      {/* Section 2: Add Candidate Listing */}
      <div className="border-b border-slate-200 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Plus className="h-3.5 w-3.5 text-emerald-600" />
            <span>Pin Candidate Apartment</span>
          </div>
          <button
            type="button"
            onClick={onTogglePinApartment}
            className={`text-xs font-medium transition-colors ${
              pinMode === 'apartment'
                ? 'text-amber-700 underline'
                : 'text-emerald-700 hover:text-emerald-800'
            }`}
          >
            {pinMode === 'apartment' ? 'Cancel map pin' : 'Drop pin on map'}
          </button>
        </div>

        <div className="mb-2.5 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="draft-rent" className="mb-1 block text-[11px] font-medium text-slate-500">
              Monthly Rent ($)
            </label>
            <input
              id="draft-rent"
              type="number"
              min={0}
              step={50}
              value={draftRent}
              onChange={(e) => setDraftRent(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>
          <div>
            <label htmlFor="draft-beds" className="mb-1 block text-[11px] font-medium text-slate-500">
              Layout
            </label>
            <select
              id="draft-beds"
              value={draftBeds}
              onChange={(e) => setDraftBeds(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            >
              <option value="Studio">Studio</option>
              <option value="1 BR">1 BR</option>
              <option value="2 BR">2 BR</option>
              <option value="3 BR+">3 BR+</option>
            </select>
          </div>
        </div>

        <PlaceSearchInput
          placeholder="Search apartment address or building..."
          onPlaceSelect={(place) =>
            onAddListingFromSearch(place, Number(draftRent) || 0, draftBeds)
          }
          ariaLabel="Search apartment address"
        />
      </div>

      {/* Section 3: Ranked Listings List */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 bg-slate-50/70">
        <span className="text-xs font-semibold text-slate-700 tabular-nums">
          Candidate Listings ({listings.length})
        </span>
        <div className="flex items-center gap-1 rounded-md bg-slate-200/70 p-0.5 text-xs">
          {(['score', 'commute', 'rent'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSortBy(option)}
              className={`rounded px-2 py-1 font-medium capitalize transition-colors ${
                sortBy === option
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
        {sortedListings.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <MapPin className="mb-3 h-7 w-7 text-slate-300" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              No apartments pinned yet
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
              Search an address above or click <span className="font-medium text-slate-700">Pin Listing</span> to drop pins directly onto neighborhoods you are considering.
            </p>
            <button
              type="button"
              onClick={onTogglePinApartment}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Pin First Apartment on Map</span>
            </button>
          </div>
        ) : (
          sortedListings.map((listing, idx) => {
            const breakdown = scoresById[listing.id];
            const score = breakdown?.total ?? 0;
            const tone = getScoreTone(score);
            const isSelected = listing.id === selectedListingId;
            const topGym = listing.gyms[0];
            const topGrocery = listing.groceries[0];

            return (
              <div
                key={listing.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectListing(listing.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectListing(listing.id);
                  }
                }}
                className={`group cursor-pointer p-4 transition-colors focus:outline-none focus-visible:bg-slate-50 ${
                  isSelected ? 'bg-slate-50' : 'bg-white hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="font-mono font-semibold text-slate-700">#{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{listing.bedrooms}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">
                        {formatCurrency(listing.monthlyRent)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-display text-base font-semibold text-slate-900">
                      {listing.name}
                    </h3>
                    {listing.address && (
                      <p className="truncate text-xs text-slate-500">{listing.address}</p>
                    )}
                  </div>

                  {/* Tabular Score */}
                  <div className="flex shrink-0 flex-col items-end">
                    {listing.analysisStatus === 'loading' ? (
                      <div className="flex h-10 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white">
                        <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                      </div>
                    ) : (
                      <div
                        className={`flex flex-col items-end rounded-lg border px-2.5 py-1 ${tone.bg} ${tone.border}`}
                      >
                        <span className={`font-mono text-lg font-semibold leading-none tabular-nums ${tone.text}`}>
                          {score}
                        </span>
                        <span className={`mt-0.5 text-[10px] font-medium ${tone.text}`}>
                          {tone.label}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Real distance & duration summary */}
                {listing.analysisStatus === 'error' ? (
                  <div className="mt-2.5 flex items-center justify-between text-xs text-rose-700">
                    <span className="truncate">{listing.analysisError || 'Failed to measure neighborhood'}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRefreshListing(listing.id);
                      }}
                      className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Train className="h-3 w-3 text-blue-600" />
                        <span>Work</span>
                      </div>
                      <div className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                        {workAnchor
                          ? formatDurationMinutes(
                              listing.workRoutes.transit?.durationMinutes ??
                                listing.workRoutes.walking?.durationMinutes
                            )
                          : 'No anchor'}
                      </div>
                      {workAnchor && listing.workRoutes.walking?.durationMinutes && (
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          Walk {formatDurationMinutes(listing.workRoutes.walking.durationMinutes)}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <ShoppingCart className="h-3 w-3 text-amber-600" />
                        <span>Grocery</span>
                      </div>
                      <div className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                        {topGrocery
                          ? formatDurationMinutes(topGrocery.routes?.walking?.durationMinutes)
                          : 'None'}
                      </div>
                      {topGrocery && (
                        <div className="truncate text-[11px] text-slate-500 tabular-nums">
                          {formatDistance(
                            topGrocery.routes?.walking?.distanceMeters ??
                              topGrocery.straightLineMeters
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Dumbbell className="h-3 w-3 text-violet-600" />
                        <span>Gym</span>
                      </div>
                      <div className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                        {topGym
                          ? formatDurationMinutes(topGym.routes?.walking?.durationMinutes)
                          : 'None'}
                      </div>
                      {topGym && (
                        <div className="truncate text-[11px] text-slate-500 tabular-nums">
                          {formatDistance(
                            topGym.routes?.walking?.distanceMeters ??
                              topGym.straightLineMeters
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <Footprints className="h-3 w-3" />
                    <span>{isSelected ? 'Inspecting details' : 'Inspect breakdown'}</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Refresh routes for ${listing.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRefreshListing(listing.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${listing.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteListing(listing.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
