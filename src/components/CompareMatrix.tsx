import React, { useMemo } from 'react';
import { ArrowRight, MapPin, Trash2 } from 'lucide-react';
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

interface CompareMatrixProps {
  listings: CandidateListing[];
  scoresById: Record<string, ScoreBreakdown>;
  workAnchor: WorkAnchor | null;
  onInspectOnMap: (id: string) => void;
  onDeleteListing: (id: string) => void;
  onStartPinning: () => void;
}

export const CompareMatrix: React.FC<CompareMatrixProps> = ({
  listings,
  scoresById,
  workAnchor,
  onInspectOnMap,
  onDeleteListing,
  onStartPinning,
}) => {
  const sorted = useMemo(
    () =>
      [...listings].sort(
        (a, b) => (scoresById[b.id]?.total ?? 0) - (scoresById[a.id]?.total ?? 0)
      ),
    [listings, scoresById]
  );

  const bestHighlights = useMemo(() => {
    let bestScore = -1;
    let lowestRent = Number.MAX_SAFE_INTEGER;
    let fastestWorkTransit = Number.MAX_SAFE_INTEGER;
    let fastestGroceryWalk = Number.MAX_SAFE_INTEGER;
    let fastestGymWalk = Number.MAX_SAFE_INTEGER;

    for (const item of sorted) {
      const s = scoresById[item.id]?.total ?? 0;
      if (s > bestScore) bestScore = s;
      if (item.monthlyRent > 0 && item.monthlyRent < lowestRent) {
        lowestRent = item.monthlyRent;
      }
      const wt = item.workRoutes.transit?.durationMinutes;
      if (wt !== null && wt !== undefined && wt < fastestWorkTransit) {
        fastestWorkTransit = wt;
      }
      const gw = item.groceries[0]?.routes?.walking?.durationMinutes;
      if (gw !== null && gw !== undefined && gw < fastestGroceryWalk) {
        fastestGroceryWalk = gw;
      }
      const gymW = item.gyms[0]?.routes?.walking?.durationMinutes;
      if (gymW !== null && gymW !== undefined && gymW < fastestGymWalk) {
        fastestGymWalk = gymW;
      }
    }

    return {
      bestScore,
      lowestRent,
      fastestWorkTransit,
      fastestGroceryWalk,
      fastestGymWalk,
    };
  }, [sorted, scoresById]);

  if (sorted.length === 0) {
    return (
      <div className="flex h-full flex-1 items-center justify-center bg-slate-50 p-8">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
          <MapPin className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          <h2 className="font-display text-xl font-semibold text-slate-900">
            No listings to compare yet
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Pin two or more candidate apartments on the map to compare their real transit commutes, walking times to gyms and grocery stores, and weighted scores side by side.
          </p>
          <button
            type="button"
            onClick={onStartPinning}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4" />
            <span>Explore & Pin Listings</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50 p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Neighborhood Comparison Matrix
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Side-by-side comparison using live Google Maps transit and walking routes
              {workAnchor ? ` anchored to ${workAnchor.name}` : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartPinning}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Pin Another Listing</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Rank & Apartment</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3 text-right">Rent</th>
                <th className="px-4 py-3">Work Transit</th>
                <th className="px-4 py-3">Work Walk</th>
                <th className="px-4 py-3">Nearest Grocery</th>
                <th className="px-4 py-3">Nearest Gym</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {sorted.map((item, idx) => {
                const breakdown = scoresById[item.id];
                const score = breakdown?.total ?? 0;
                const tone = getScoreTone(score);
                const topGrocery = item.groceries[0];
                const topGym = item.gyms[0];

                const isTopScore = score === bestHighlights.bestScore && score > 0;
                const isLowestRent =
                  item.monthlyRent > 0 && item.monthlyRent === bestHighlights.lowestRent;
                const isFastestTransit =
                  item.workRoutes.transit?.durationMinutes === bestHighlights.fastestWorkTransit;
                const isClosestGrocery =
                  topGrocery?.routes?.walking?.durationMinutes === bestHighlights.fastestGroceryWalk;
                const isClosestGym =
                  topGym?.routes?.walking?.durationMinutes === bestHighlights.fastestGymWalk;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-mono font-semibold text-slate-700">#{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.bedrooms}</span>
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-900">{item.name}</div>
                      {item.address && (
                        <div className="max-w-[230px] truncate text-xs text-slate-500">
                          {item.address}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <span
                        className={`inline-block font-mono text-base font-bold tabular-nums ${
                          isTopScore ? 'text-emerald-700' : tone.text
                        }`}
                      >
                        {score}
                      </span>
                      <span className="ml-0.5 font-mono text-xs text-slate-400">/100</span>
                    </td>

                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <span className={isLowestRent ? 'font-semibold text-emerald-700' : 'text-slate-900'}>
                        {formatCurrency(item.monthlyRent)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                      {workAnchor ? (
                        <div>
                          <div className={isFastestTransit ? 'font-semibold text-blue-700' : 'text-slate-900'}>
                            {formatDurationMinutes(item.workRoutes.transit?.durationMinutes)}
                          </div>
                          <div className="text-slate-500">
                            {formatDistance(item.workRoutes.transit?.distanceMeters)}
                            {item.workRoutes.transit?.transitSummary
                              ? ` · ${item.workRoutes.transit.transitSummary}`
                              : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">No anchor</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                      {workAnchor ? (
                        <div>
                          <div className="text-slate-900">
                            {formatDurationMinutes(item.workRoutes.walking?.durationMinutes)}
                          </div>
                          <div className="text-slate-500">
                            {formatDistance(item.workRoutes.walking?.distanceMeters)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">No anchor</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      {topGrocery ? (
                        <div>
                          <div className="max-w-[170px] truncate font-medium text-slate-900">
                            {topGrocery.name}
                          </div>
                          <div
                            className={`font-mono tabular-nums ${
                              isClosestGrocery ? 'font-semibold text-emerald-700' : 'text-slate-600'
                            }`}
                          >
                            Walk {formatDurationMinutes(topGrocery.routes?.walking?.durationMinutes)} ·{' '}
                            {formatDistance(
                              topGrocery.routes?.walking?.distanceMeters ??
                                topGrocery.straightLineMeters
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">None nearby</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      {topGym ? (
                        <div>
                          <div className="max-w-[170px] truncate font-medium text-slate-900">
                            {topGym.name}
                          </div>
                          <div
                            className={`font-mono tabular-nums ${
                              isClosestGym ? 'font-semibold text-emerald-700' : 'text-slate-600'
                            }`}
                          >
                            Walk {formatDurationMinutes(topGym.routes?.walking?.durationMinutes)} ·{' '}
                            {formatDistance(
                              topGym.routes?.walking?.distanceMeters ?? topGym.straightLineMeters
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">None nearby</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectOnMap(item.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <span>Map</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteListing(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
