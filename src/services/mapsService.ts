import type {
  AmenityCategory,
  DualRouteMetrics,
  LatLngPoint,
  NearbyAmenity,
  RouteMetric,
} from '../types/apartment';

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export function notifyIfQuotaError(err: unknown): void {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err ?? '');
  if (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export async function lookupPlaceNearPoint(
  placesLib: google.maps.PlacesLibrary,
  point: LatLngPoint
): Promise<{ name: string; address: string; placeId?: string }> {
  try {
    const { places } = await placesLib.Place.searchNearby({
      fields: ['id', 'displayName', 'formattedAddress', 'location'],
      locationRestriction: {
        center: point,
        radius: 90,
      },
      maxResultCount: 1,
      rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
      internalUsageAttributionIds: ATTRIBUTION_IDS,
    });

    const match = places?.[0];
    if (match) {
      return {
        name: match.displayName || `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
        address: match.formattedAddress || `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`,
        placeId: match.id,
      };
    }
  } catch (err) {
    notifyIfQuotaError(err);
    // Fall back to coordinate label when no nearby POI is returned
  }

  return {
    name: `Pinned Apartment (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`,
    address: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`,
  };
}

export async function searchNearbyAmenities(
  placesLib: google.maps.PlacesLibrary,
  origin: LatLngPoint,
  category: AmenityCategory
): Promise<NearbyAmenity[]> {
  const includedPrimaryTypes =
    category === 'gym'
      ? ['gym', 'fitness_center']
      : ['supermarket', 'grocery_store'];

  let places: google.maps.places.Place[] | undefined;
  try {
    const res = await placesLib.Place.searchNearby({
      fields: [
        'id',
        'displayName',
        'formattedAddress',
        'location',
        'rating',
        'userRatingCount',
        'googleMapsURI',
      ],
      locationRestriction: {
        center: origin,
        radius: 2500,
      },
      includedPrimaryTypes,
      maxResultCount: 4,
      rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
      internalUsageAttributionIds: ATTRIBUTION_IDS,
    });
    places = res.places;
  } catch (err) {
    notifyIfQuotaError(err);
    throw err;
  }

  if (!places || places.length === 0) {
    return [];
  }

  return places
    .filter((place) => Boolean(place.location))
    .map((place, index) => {
      const loc = {
        lat: place.location!.lat(),
        lng: place.location!.lng(),
      };
      return {
        id: place.id || `${category}-${index}-${loc.lat.toFixed(5)}`,
        category,
        name: place.displayName || (category === 'gym' ? 'Fitness Center' : 'Grocery Market'),
        address: place.formattedAddress || '',
        location: loc,
        rating: place.rating ?? null,
        userRatingCount: place.userRatingCount ?? null,
        googleMapsURI: place.googleMapsURI ?? null,
        straightLineMeters: haversineMeters(origin, loc),
      };
    })
    .sort((a, b) => a.straightLineMeters - b.straightLineMeters);
}

function extractTransitSummary(route: google.maps.routes.Route): string | undefined {
  const legs = route.legs;
  if (!legs || legs.length === 0) return undefined;

  const lineNames: string[] = [];
  for (const leg of legs) {
    const steps = leg.steps || [];
    for (const step of steps) {
      const line = step.transitDetails?.transitLine;
      if (line) {
        const label = (line as unknown as { nameShort?: string }).nameShort || line.name;
        if (label && !lineNames.includes(label)) {
          lineNames.push(label);
        }
      }
    }
  }

  if (lineNames.length === 0) return undefined;
  return lineNames.slice(0, 3).join(' → ');
}

export async function computeSingleRoute(
  routesLib: google.maps.RoutesLibrary,
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: 'TRANSIT' | 'WALKING'
): Promise<RouteMetric> {
  try {
    const request: google.maps.routes.ComputeRoutesRequest = {
      origin,
      destination,
      travelMode: travelMode as google.maps.TravelModeString,
      fields: ['path', 'distanceMeters', 'durationMillis', 'legs'],
      internalUsageAttributionIds: ATTRIBUTION_IDS,
    };

    const response = await routesLib.Route.computeRoutes(request);
    const route = response.routes?.[0];

    if (!route) {
      return {
        travelMode,
        durationMinutes: null,
        distanceMeters: null,
        path: [],
        status: 'unavailable',
      };
    }

    const durationMinutes =
      typeof route.durationMillis === 'number' && Number.isFinite(route.durationMillis)
        ? Math.max(1, Math.round(route.durationMillis / 60000))
        : null;

    const distanceMeters =
      typeof route.distanceMeters === 'number' && Number.isFinite(route.distanceMeters)
        ? route.distanceMeters
        : null;

    const path: LatLngPoint[] = (route.path || []).map((pt) => ({
      lat: pt.lat,
      lng: pt.lng,
    }));

    const transitSummary =
      travelMode === 'TRANSIT' ? extractTransitSummary(route) : undefined;

    return {
      travelMode,
      durationMinutes,
      distanceMeters,
      path,
      transitSummary,
      status: durationMinutes !== null ? 'ok' : 'unavailable',
    };
  } catch (err) {
    notifyIfQuotaError(err);
    return {
      travelMode,
      durationMinutes: null,
      distanceMeters: null,
      path: [],
      status: 'error',
      errorMessage: err instanceof Error ? err.message : 'Route calculation failed',
    };
  }
}

export async function computeDualRoutes(
  routesLib: google.maps.RoutesLibrary,
  origin: LatLngPoint,
  destination: LatLngPoint
): Promise<DualRouteMetrics> {
  const [transit, walking] = await Promise.all([
    computeSingleRoute(routesLib, origin, destination, 'TRANSIT'),
    computeSingleRoute(routesLib, origin, destination, 'WALKING'),
  ]);

  return { transit, walking };
}
