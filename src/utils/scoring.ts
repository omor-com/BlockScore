import type {
  CandidateListing,
  ScoreBreakdown,
  ScoringWeights,
  WorkAnchor,
} from '../types/apartment';

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  workCommute: 40,
  groceryAccess: 25,
  gymAccess: 20,
  budgetFit: 15,
  targetMaxRent: 3400,
  targetMaxCommuteMinutes: 45,
  targetMaxAmenityWalkMinutes: 15,
  preferredWorkMode: 'best',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getBestWorkMinutes(
  listing: CandidateListing,
  preferredMode: ScoringWeights['preferredWorkMode']
): number | null {
  const transitMin = listing.workRoutes.transit?.durationMinutes ?? null;
  const walkMin = listing.workRoutes.walking?.durationMinutes ?? null;

  if (preferredMode === 'TRANSIT') return transitMin ?? walkMin;
  if (preferredMode === 'WALKING') return walkMin ?? transitMin;
  if (transitMin !== null && walkMin !== null) return Math.min(transitMin, walkMin);
  return transitMin ?? walkMin;
}

export function computeListingScore(
  listing: CandidateListing,
  workAnchor: WorkAnchor | null,
  weights: ScoringWeights
): ScoreBreakdown {
  const bestWorkMinutes = workAnchor
    ? getBestWorkMinutes(listing, weights.preferredWorkMode)
    : null;

  const topGrocery = listing.groceries[0];
  const bestGroceryWalkMinutes =
    topGrocery?.routes?.walking?.durationMinutes ??
    topGrocery?.routes?.transit?.durationMinutes ??
    null;

  const topGym = listing.gyms[0];
  const bestGymWalkMinutes =
    topGym?.routes?.walking?.durationMinutes ??
    topGym?.routes?.transit?.durationMinutes ??
    null;

  // Work Commute Sub-score (0-100): 5 min or less -> 100, targetMax -> 40, 2x targetMax -> 0
  let workScore = 70; // Neutral if no work anchor is set yet
  if (workAnchor) {
    if (bestWorkMinutes !== null) {
      const target = Math.max(10, weights.targetMaxCommuteMinutes);
      if (bestWorkMinutes <= 8) {
        workScore = 100;
      } else if (bestWorkMinutes <= target) {
        workScore = 100 - ((bestWorkMinutes - 8) / (target - 8)) * 40;
      } else {
        workScore = Math.max(0, 60 - ((bestWorkMinutes - target) / target) * 60);
      }
    } else {
      workScore = 0;
    }
  }

  // Grocery Access Sub-score (0-100): 3 min walk -> 100, targetMaxWalk -> 55, 2.5x -> 0, plus slight density bonus
  let groceryScore = 0;
  if (bestGroceryWalkMinutes !== null) {
    const walkTarget = Math.max(5, weights.targetMaxAmenityWalkMinutes);
    const base =
      bestGroceryWalkMinutes <= 3
        ? 95
        : bestGroceryWalkMinutes <= walkTarget
          ? 95 - ((bestGroceryWalkMinutes - 3) / (walkTarget - 3)) * 35
          : Math.max(0, 60 - ((bestGroceryWalkMinutes - walkTarget) / (walkTarget * 1.5)) * 60);
    const countBonus = Math.min(5, listing.groceries.length * 1.5);
    groceryScore = clamp(base + countBonus, 0, 100);
  }

  // Gym Access Sub-score (0-100)
  let gymScore = 0;
  if (bestGymWalkMinutes !== null) {
    const walkTarget = Math.max(5, weights.targetMaxAmenityWalkMinutes);
    const base =
      bestGymWalkMinutes <= 3
        ? 95
        : bestGymWalkMinutes <= walkTarget
          ? 95 - ((bestGymWalkMinutes - 3) / (walkTarget - 3)) * 35
          : Math.max(0, 60 - ((bestGymWalkMinutes - walkTarget) / (walkTarget * 1.5)) * 60);
    const countBonus = Math.min(5, listing.gyms.length * 1.5);
    gymScore = clamp(base + countBonus, 0, 100);
  }

  // Budget Fit Sub-score (0-100): <= 80% of target rent -> 100, at target -> 70, 30% over -> 0
  let budgetScore = 75;
  if (listing.monthlyRent > 0 && weights.targetMaxRent > 0) {
    const ratio = listing.monthlyRent / weights.targetMaxRent;
    if (ratio <= 0.75) {
      budgetScore = 100;
    } else if (ratio <= 1) {
      budgetScore = 100 - ((ratio - 0.75) / 0.25) * 30;
    } else {
      budgetScore = Math.max(0, 70 - ((ratio - 1) / 0.35) * 70);
    }
  }

  const activeWorkWeight = workAnchor ? weights.workCommute : 0;
  const totalWeight =
    activeWorkWeight + weights.groceryAccess + weights.gymAccess + weights.budgetFit;

  const weightedSum =
    workScore * activeWorkWeight +
    groceryScore * weights.groceryAccess +
    gymScore * weights.gymAccess +
    budgetScore * weights.budgetFit;

  const total = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

  return {
    total: clamp(total, 0, 100),
    workScore: Math.round(workScore),
    groceryScore: Math.round(groceryScore),
    gymScore: Math.round(gymScore),
    budgetScore: Math.round(budgetScore),
    bestWorkMinutes,
    bestGroceryWalkMinutes,
    bestGymWalkMinutes,
  };
}

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) {
    return '—';
  }
  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) {
    return '—';
  }
  const miles = meters / 1609.344;
  if (miles < 0.2) {
    const feet = Math.round(meters * 3.28084);
    return `${feet.toLocaleString()} ft`;
  }
  return `${miles.toFixed(1)} mi`;
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Rent unset';
  return `$${Math.round(amount).toLocaleString()}/mo`;
}

export function getScoreTone(score: number): {
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  if (score >= 80) {
    return {
      text: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      label: 'Strong match',
    };
  }
  if (score >= 60) {
    return {
      text: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      label: 'Balanced',
    };
  }
  return {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    label: 'Trade-offs',
  };
}
