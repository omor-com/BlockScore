export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface WorkAnchor {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  placeId?: string;
}

export interface RouteMetric {
  travelMode: 'TRANSIT' | 'WALKING';
  durationMinutes: number | null;
  distanceMeters: number | null;
  path: LatLngPoint[];
  transitSummary?: string;
  status: 'ok' | 'unavailable' | 'error';
  errorMessage?: string;
}

export interface DualRouteMetrics {
  transit: RouteMetric | null;
  walking: RouteMetric | null;
}

export type AmenityCategory = 'gym' | 'grocery';

export interface NearbyAmenity {
  id: string;
  category: AmenityCategory;
  name: string;
  address: string;
  location: LatLngPoint;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsURI?: string | null;
  straightLineMeters: number;
  routes?: DualRouteMetrics;
}

export interface CandidateListing {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  placeId?: string;
  monthlyRent: number;
  bedrooms: string;
  notes: string;
  createdAt: number;
  analysisStatus: 'idle' | 'loading' | 'ready' | 'error';
  analysisError?: string;
  workRoutes: DualRouteMetrics;
  gyms: NearbyAmenity[];
  groceries: NearbyAmenity[];
}

export interface ScoringWeights {
  workCommute: number;
  groceryAccess: number;
  gymAccess: number;
  budgetFit: number;
  targetMaxRent: number;
  targetMaxCommuteMinutes: number;
  targetMaxAmenityWalkMinutes: number;
  preferredWorkMode: 'best' | 'TRANSIT' | 'WALKING';
}

export interface ScoreBreakdown {
  total: number;
  workScore: number;
  groceryScore: number;
  gymScore: number;
  budgetScore: number;
  bestWorkMinutes: number | null;
  bestGroceryWalkMinutes: number | null;
  bestGymWalkMinutes: number | null;
}

export type ActiveRouteFocus =
  | { type: 'all' }
  | { type: 'work'; mode: 'TRANSIT' | 'WALKING' }
  | { type: 'amenity'; category: AmenityCategory; amenityId: string; mode: 'TRANSIT' | 'WALKING' };
