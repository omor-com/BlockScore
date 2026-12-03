import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { ScoringWeights } from '../types/apartment';
import { DEFAULT_SCORING_WEIGHTS } from '../utils/scoring';

interface ScoringWeightsPanelProps {
  weights: ScoringWeights;
  onChangeWeights: (next: ScoringWeights) => void;
  onBackToMap: () => void;
}

export const ScoringWeightsPanel: React.FC<ScoringWeightsPanelProps> = ({
  weights,
  onChangeWeights,
  onBackToMap,
}) => {
  const totalWeight =
    weights.workCommute + weights.groceryAccess + weights.gymAccess + weights.budgetFit;

  const pct = (value: number) =>
    totalWeight > 0 ? Math.round((value / totalWeight) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 lg:p-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Scoring Weights & Targets
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Adjust how commute time, grocery proximity, gym access, and monthly rent combine into each apartment&apos;s 0–100 score.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeWeights(DEFAULT_SCORING_WEIGHTS)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={onBackToMap}
              className="inline-flex h-9 items-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
            >
              View Scored Map
            </button>
          </div>
        </div>

        {/* Priority Weights */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Category Importance
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Normalized to 100%
            </span>
          </div>

          {(
            [
              {
                key: 'workCommute',
                label: 'Work Commute',
                desc: 'Transit and walking travel time to your work anchor.',
                accent: 'accent-blue-600',
              },
              {
                key: 'groceryAccess',
                label: 'Grocery Access',
                desc: 'Walking time to nearest supermarkets and local markets.',
                accent: 'accent-amber-600',
              },
              {
                key: 'gymAccess',
                label: 'Gym Access',
                desc: 'Walking time to nearby gyms and fitness centers.',
                accent: 'accent-violet-600',
              },
              {
                key: 'budgetFit',
                label: 'Monthly Budget Fit',
                desc: 'Comparison of listing monthly rent against your target budget.',
                accent: 'accent-emerald-600',
              },
            ] as const
          ).map((row) => (
            <div key={row.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <label htmlFor={`weight-${row.key}`} className="text-sm font-semibold text-slate-900">
                    {row.label}
                  </label>
                  <p className="text-xs text-slate-500">{row.desc}</p>
                </div>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {pct(weights[row.key])}%
                </span>
              </div>
              <input
                id={`weight-${row.key}`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={weights[row.key]}
                onChange={(e) =>
                  onChangeWeights({
                    ...weights,
                    [row.key]: Number(e.target.value),
                  })
                }
                className={`w-full cursor-pointer ${row.accent}`}
              />
            </div>
          ))}
        </div>

        {/* Target Thresholds */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Personal Benchmarks
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="target-max-rent" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Target Monthly Rent Ceiling ($)
              </label>
              <input
                id="target-max-rent"
                type="number"
                min={500}
                step={100}
                value={weights.targetMaxRent}
                onChange={(e) =>
                  onChangeWeights({
                    ...weights,
                    targetMaxRent: Math.max(500, Number(e.target.value) || 500),
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="preferred-work-mode" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Commute Mode Evaluated
              </label>
              <select
                id="preferred-work-mode"
                value={weights.preferredWorkMode}
                onChange={(e) =>
                  onChangeWeights({
                    ...weights,
                    preferredWorkMode: e.target.value as ScoringWeights['preferredWorkMode'],
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="best">Fastest of Transit or Walk</option>
                <option value="TRANSIT">Transit Priority</option>
                <option value="WALKING">Walking Only</option>
              </select>
            </div>

            <div>
              <label htmlFor="target-commute-min" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Ideal Max Work Commute (minutes)
              </label>
              <input
                id="target-commute-min"
                type="number"
                min={10}
                max={120}
                step={5}
                value={weights.targetMaxCommuteMinutes}
                onChange={(e) =>
                  onChangeWeights({
                    ...weights,
                    targetMaxCommuteMinutes: Math.max(10, Number(e.target.value) || 30),
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="target-amenity-walk" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Ideal Max Walk to Gym / Grocery (minutes)
              </label>
              <input
                id="target-amenity-walk"
                type="number"
                min={5}
                max={45}
                step={1}
                value={weights.targetMaxAmenityWalkMinutes}
                onChange={(e) =>
                  onChangeWeights({
                    ...weights,
                    targetMaxAmenityWalkMinutes: Math.max(5, Number(e.target.value) || 15),
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
