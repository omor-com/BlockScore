import React from 'react';
import {
  Briefcase,
  Dumbbell,
  ExternalLink,
  Footprints,
  Loader2,
  RefreshCw,
  ShoppingCart,
  Train,
  X,
} from 'lucide-react';
import type {
  ActiveRouteFocus,
  CandidateListing,
  NearbyAmenity,
  ScoreBreakdown,
  ScoringWeights,
  WorkAnchor,
} from '../types/apartment';
import {
  formatDistance,
  formatDurationMinutes,
  getScoreTone,
} from '../utils/scoring';

interface ListingDetailDrawerProps {
  listing: CandidateListing;
  breakdown: ScoreBreakdown;
  weights: ScoringWeights;
  workAnchor: WorkAnchor | null;
  routeFocus: ActiveRouteFocus;
  onChangeRouteFocus: (focus: ActiveRouteFocus) => void;
  onUpdateListing: (
    id: string,
    patch: Partial<Pick<CandidateListing, 'name' | 'monthlyRent' | 'bedrooms' | 'notes'>>
  ) => void;
  onRefreshListing: (id: string) => void;
  onClose: () => void;
}

const AmenityRow: React.FC<{
  amenity: NearbyAmenity;
  isActive: boolean;
  onFocusRoute: (mode: 'WALKING' | 'TRANSIT') => void;
}> = ({ amenity, isActive, onFocusRoute }) => {
  const walkMin = amenity.routes?.walking?.durationMinutes;
  const walkDist = amenity.routes?.walking?.distanceMeters ?? amenity.straightLineMeters;
  const transitMin = amenity.routes?.transit?.durationMinutes;

  return (
    <div
      className={`rounded-lg border p-3 transition-colors ${
        isActive ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900">
            {amenity.name}
          </div>
          {amenity.address && (
            <div className="truncate text-xs text-slate-500">{amenity.address}</div>
          )}
        </div>
        {amenity.googleMapsURI && (
          <a
            href={amenity.googleMapsURI}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${amenity.name} in Google Maps`}
            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <div className="flex items-center gap-3 font-mono text-xs text-slate-700 tabular-nums">
          <button
            type="button"
            onClick={() => onFocusRoute('WALKING')}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <Footprints className="h-3 w-3 text-emerald-600" />
            <span>{formatDurationMinutes(walkMin)}</span>
            <span className="text-slate-400">({formatDistance(walkDist)})</span>
          </button>
          {transitMin !== null && transitMin !== undefined && (
            <button
              type="button"
              onClick={() => onFocusRoute('TRANSIT')}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-blue-50 hover:text-blue-800"
            >
              <Train className="h-3 w-3 text-blue-600" />
              <span>{formatDurationMinutes(transitMin)}</span>
            </button>
          )}
        </div>
        {amenity.rating && (
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {amenity.rating.toFixed(1)}
            {amenity.userRatingCount ? ` (${amenity.userRatingCount.toLocaleString()})` : ''}
          </span>
        )}
      </div>
    </div>
  );
};

export const ListingDetailDrawer: React.FC<ListingDetailDrawerProps> = ({
  listing,
  breakdown,
  weights,
  workAnchor,
  routeFocus,
  onChangeRouteFocus,
  onUpdateListing,
  onRefreshListing,
  onClose,
}) => {
  const tone = getScoreTone(breakdown.total);

  return (
    <section
      aria-label="Selected apartment details"
      className="flex h-full w-full flex-col border-l border-slate-200 bg-white lg:w-[390px] lg:shrink-0"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
        <div className="min-w-0 flex-1">
          <input
            type="text"
            value={listing.name}
            aria-label="Listing name"
            onChange={(e) => onUpdateListing(listing.id, { name: e.target.value })}
            className="w-full truncate rounded border border-transparent bg-transparent font-display text-lg font-bold text-slate-900 hover:border-slate-200 focus:border-emerald-600 focus:bg-white focus:px-1.5 focus:outline-none"
          />
          {listing.address && (
            <p className="mt-0.5 truncate text-xs text-slate-500">{listing.address}</p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onRefreshListing(listing.id)}
            aria-label="Recalculate neighborhood distances"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <RefreshCw
              className={`h-4 w-4 ${listing.analysisStatus === 'loading' ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {/* Composite Score & Sub-scores */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500">Overall Listing Score</div>
              <div className="mt-0.5 text-xs text-slate-500">{tone.label} based on your weights</div>
            </div>
            <div className={`rounded-lg border px-3 py-1.5 text-right ${tone.bg} ${tone.border}`}>
              <span className={`font-mono text-2xl font-bold leading-none tabular-nums ${tone.text}`}>
                {breakdown.total}
              </span>
              <span className={`ml-0.5 font-mono text-xs ${tone.text}`}>/100</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-200/80 pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                Work ({workAnchor ? `${weights.workCommute}w` : 'unset'})
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {workAnchor ? `${breakdown.workScore}/100` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Grocery ({weights.groceryAccess}w)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {breakdown.groceryScore}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Gym ({weights.gymAccess}w)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {breakdown.gymScore}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Budget ({weights.budgetFit}w)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {breakdown.budgetScore}/100
              </span>
            </div>
          </div>
        </div>

        {/* Editable Listing Attributes */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="detail-rent" className="mb-1 block text-xs font-medium text-slate-600">
              Monthly Rent ($)
            </label>
            <input
              id="detail-rent"
              type="number"
              min={0}
              step={50}
              value={listing.monthlyRent || ''}
              onChange={(e) =>
                onUpdateListing(listing.id, { monthlyRent: Number(e.target.value) || 0 })
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="detail-beds" className="mb-1 block text-xs font-medium text-slate-600">
              Layout
            </label>
            <select
              id="detail-beds"
              value={listing.bedrooms}
              onChange={(e) => onUpdateListing(listing.id, { bedrooms: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="Studio">Studio</option>
              <option value="1 BR">1 BR</option>
              <option value="2 BR">2 BR</option>
              <option value="3 BR+">3 BR+</option>
            </select>
          </div>
        </div>

        {/* Work Commute Comparison */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Briefcase className="h-3.5 w-3.5 text-blue-600" />
              <span>Commute to Work</span>
            </h3>
            {workAnchor && (
              <span className="max-w-[170px] truncate text-xs text-slate-500">
                {workAnchor.name}
              </span>
            )}
          </div>

          {!workAnchor ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              Set a Work location in the left panel to compare real transit and walking times.
            </div>
          ) : listing.analysisStatus === 'loading' ? (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Computing transit & walking routes...</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeRouteFocus({ type: 'work', mode: 'TRANSIT' })}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  routeFocus.type === 'work' && routeFocus.mode === 'TRANSIT'
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
                  <Train className="h-3.5 w-3.5" />
                  <span>Transit</span>
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatDurationMinutes(listing.workRoutes.transit?.durationMinutes)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {formatDistance(listing.workRoutes.transit?.distanceMeters)}
                  {listing.workRoutes.transit?.transitSummary
                    ? ` · ${listing.workRoutes.transit.transitSummary}`
                    : ''}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeRouteFocus({ type: 'work', mode: 'WALKING' })}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  routeFocus.type === 'work' && routeFocus.mode === 'WALKING'
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Walking</span>
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatDurationMinutes(listing.workRoutes.walking?.durationMinutes)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {formatDistance(listing.workRoutes.walking?.distanceMeters)}
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Nearby Grocery Stores */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <ShoppingCart className="h-3.5 w-3.5 text-amber-600" />
              <span>Nearest Grocery Stores</span>
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {listing.groceries.length} found
            </span>
          </div>
          {listing.analysisStatus === 'loading' ? (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Searching nearby markets...</span>
            </div>
          ) : listing.groceries.length === 0 ? (
            <p className="text-xs text-slate-500">No grocery stores found within 2.5 km.</p>
          ) : (
            <div className="space-y-2">
              {listing.groceries.map((grocery) => (
                <AmenityRow
                  key={grocery.id}
                  amenity={grocery}
                  isActive={
                    routeFocus.type === 'amenity' &&
                    routeFocus.category === 'grocery' &&
                    routeFocus.amenityId === grocery.id
                  }
                  onFocusRoute={(mode) =>
                    onChangeRouteFocus({
                      type: 'amenity',
                      category: 'grocery',
                      amenityId: grocery.id,
                      mode,
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Nearby Gyms */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Dumbbell className="h-3.5 w-3.5 text-violet-600" />
              <span>Nearest Gyms & Fitness</span>
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {listing.gyms.length} found
            </span>
          </div>
          {listing.analysisStatus === 'loading' ? (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Searching nearby gyms...</span>
            </div>
          ) : listing.gyms.length === 0 ? (
            <p className="text-xs text-slate-500">No gyms found within 2.5 km.</p>
          ) : (
            <div className="space-y-2">
              {listing.gyms.map((gym) => (
                <AmenityRow
                  key={gym.id}
                  amenity={gym}
                  isActive={
                    routeFocus.type === 'amenity' &&
                    routeFocus.category === 'gym' &&
                    routeFocus.amenityId === gym.id
                  }
                  onFocusRoute={(mode) =>
                    onChangeRouteFocus({
                      type: 'amenity',
                      category: 'gym',
                      amenityId: gym.id,
                      mode,
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="listing-notes" className="mb-1.5 block text-xs font-semibold text-slate-800">
            Tour Notes
          </label>
          <textarea
            id="listing-notes"
            rows={3}
            value={listing.notes}
            onChange={(e) => onUpdateListing(listing.id, { notes: e.target.value })}
            placeholder="Natural light, street noise, laundry in-unit, broker fee..."
            className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
};
