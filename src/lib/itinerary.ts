import type { Route } from "../types/route.ts";
import type { Stop } from "../types/stop.ts";

export type StopCoordinates = Stop["coordinates"];

export interface RouteMapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  centerLat: number;
  centerLng: number;
}

export type RouteCatalogSortKey = "duration" | "distance" | "title";

export interface RouteCatalogQuery {
  search?: string;
  category?: string;
  difficulty?: string;
  season?: string;
  sortKey?: RouteCatalogSortKey;
}

export interface RouteCatalogSummary {
  totalRoutes: number;
  totalStops: number;
  totalDistanceKm: number;
  categories: string[];
  difficultyCounts: Record<string, number>;
}

export interface RouteStopHighlights {
  totalStops: number;
  freeStops: number;
  paidStops: number;
  totalStopMinutes: number;
}

export interface RouteFuelCostOptions {
  litersPer100Km?: number;
  pricePerLiter?: number;
}

export interface RouteFuelCostEstimate {
  distanceKm: number;
  estimatedLiters: number;
  estimatedCost: number;
}

export type RoutePacingTier = "Quick half-day" | "Full-day scenic" | "Extended expedition";

export interface RoutePacingSummary {
  totalActiveMinutes: number;
  distanceKm: number;
  pacingTier: RoutePacingTier;
  averageSpeedKmh: number | null;
}

export interface RouteAccessProfile {
  totalStops: number;
  freeStops: number;
  paidStops: number;
  freeAccessRatioPct: number;
  isFreeEntryFriendly: boolean;
  geoSpanKm: number;
  pacingTier: RoutePacingTier;
}

export type SeasonFitLevel = "ideal" | "adaptable" | "off-peak";

export interface RouteSeasonFit {
  targetSeason: string;
  fitLevel: SeasonFitLevel;
  isYearRound: boolean;
  isFreeEntryFriendly: boolean;
}

export type FamilySuitabilityTier = "family-friendly" | "moderate-pace" | "adventurous";

export interface RouteFamilySuitability {
  suitabilityTier: FamilySuitabilityTier;
  walkingSharePct: number;
  isFreeEntryFriendly: boolean;
  totalActiveMinutes: number;
}

export interface RouteBudgetBreakdown {
  fuelCost: number;
  minEntryFeesTry: number;
  maxEntryFeesTry: number;
  freeStopCount: number;
  paidStopCount: number;
  budgetTier: "budget-friendly" | "moderate" | "premium";
}

/**
 * Parse a human-readable distance string (e.g. "185 km", "92.5 km") into numeric kilometres.
 */
export function parseDistanceKm(distanceText: string): number {
  const match = distanceText.trim().match(/(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const value = Number.parseFloat(match[1]);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Parse human-readable duration strings (e.g. "5h 15m", "45 min", "2 hours") into total minutes.
 */
export function parseDurationMinutes(durationText: string): number {
  const normalized = durationText.trim().toLowerCase();
  if (!normalized) return 0;

  let totalMinutes = 0;
  let matched = false;

  const hoursMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (hoursMatch) {
    const hours = Number.parseFloat(hoursMatch[1]);
    if (Number.isFinite(hours) && hours >= 0) {
      totalMinutes += Math.round(hours * 60);
      matched = true;
    }
  }

  const minutesMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
  if (minutesMatch) {
    const minutes = Number.parseFloat(minutesMatch[1]);
    if (Number.isFinite(minutes) && minutes >= 0) {
      totalMinutes += Math.round(minutes);
      matched = true;
    }
  }

  return matched ? totalMinutes : 0;
}

/**
 * Estimate combined driving and walking duration in minutes for a route.
 */
export function estimateRouteTotalMinutes(
  route: Pick<Route, "drivingTime" | "walkingTime">,
): number {
  return parseDurationMinutes(route.drivingTime) + parseDurationMinutes(route.walkingTime);
}

/**
 * Format a total minute count into a concise hours/minutes label (e.g. "6h 45m", "45m", "2h").
 */
export function formatMinutesLabel(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return "0m";
  }
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Build a safe, lowercase filename for exporting a route's Markdown itinerary.
 */
export function buildItineraryFilename(slug: string): string {
  const cleaned = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
  return `${cleaned || "route"}-itinerary.md`;
}

/**
 * Format a compact plain-text summary suitable for clipboard sharing.
 */
export function formatRouteShareSummary(route: Route, shareUrl?: string): string {
  const lines = [
    `${route.title} (${route.category})`,
    `${route.distance} · ${route.drivingTime} driving · ${route.difficulty}`,
    `Best season: ${route.bestSeason}`,
    "",
    route.overview,
    "",
    "Stops:",
    ...route.stops.map((stop, idx) => `${idx + 1}. ${stop.name} (${stop.duration})`),
  ];

  const trimmedUrl = shareUrl?.trim();
  if (trimmedUrl) {
    lines.push("", `Route link: ${trimmedUrl}`);
  }

  return lines.join("\n");
}

/**
 * Format a full offline-friendly Markdown itinerary for download.
 */
export function formatRouteItineraryMarkdown(route: Route): string {
  const lines: string[] = [
    `# ${route.title}`,
    "",
    `**Category:** ${route.category} | **Difficulty:** ${route.difficulty} | **Duration:** ${route.duration}`,
    `**Distance:** ${route.distance} | **Driving:** ${route.drivingTime} | **Walking:** ${route.walkingTime}`,
    `**Best Season:** ${route.bestSeason} | **Budget:** ${route.budget}`,
    "",
    "## Overview",
    route.overview,
    "",
    "## Route Timeline",
    ...route.itinerary.map((item) => `- **${item.time}:** ${item.title}`),
    "",
    "## Stops",
  ];

  route.stops.forEach((stop, index) => {
    lines.push(
      "",
      `### ${index + 1}. ${stop.name}`,
      stop.description,
      `- **Hours:** ${stop.hours}`,
      `- **Entry Fee:** ${stop.fee}`,
      `- **Parking:** ${stop.parking}`,
      `- **Access:** ${stop.access}`,
      `- **Suggested Duration:** ${stop.duration}`,
    );
    if (stop.tips.length > 0) {
      lines.push(`- **Tips:** ${stop.tips.join(" ")}`);
    }
  });

  if (route.travelTips.length > 0) {
    lines.push("", "## Travel Tips", ...route.travelTips.map((tip) => `- ${tip}`));
  }

  return lines.join("\n") + "\n";
}

/**
 * Filter and sort routes without mutating the input array, using numeric duration/distance comparisons.
 */
export function filterAndSortRoutes(
  catalog: readonly Route[],
  query: RouteCatalogQuery = {},
): Route[] {
  const search = (query.search ?? "").trim().toLowerCase();
  const category = query.category ?? "All";
  const difficulty = query.difficulty ?? "All";
  const season = query.season ?? "All";
  const sortKey = query.sortKey ?? "duration";

  return filterRoutesBySeason(catalog, season)
    .filter((route) => {
      const matchesSearch =
        !search ||
        route.title.toLowerCase().includes(search) ||
        route.overview.toLowerCase().includes(search);
      const matchesCategory = category === "All" || route.category === category;
      const matchesDifficulty = difficulty === "All" || route.difficulty === difficulty;
      return matchesSearch && matchesCategory && matchesDifficulty;
    })
    .sort((a, b) => {
      if (sortKey === "duration") {
        return estimateRouteTotalMinutes(a) - estimateRouteTotalMinutes(b) || a.title.localeCompare(b.title);
      }
      if (sortKey === "distance") {
        return parseDistanceKm(a.distance) - parseDistanceKm(b.distance) || a.title.localeCompare(b.title);
      }
      return a.title.localeCompare(b.title);
    });
}

/**
 * Summarize free/paid stop counts and cumulative suggested stop time for a route.
 */
export function summarizeStopAccessAndFees(route: Pick<Route, "stops">): RouteStopHighlights {
  let freeStops = 0;
  let totalStopMinutes = 0;

  for (const stop of route.stops) {
    if (stop.fee.trim().toLowerCase().includes("free")) {
      freeStops += 1;
    }
    totalStopMinutes += parseDurationMinutes(stop.duration);
  }

  const totalStops = route.stops.length;
  return {
    totalStops,
    freeStops,
    paidStops: totalStops - freeStops,
    totalStopMinutes,
  };
}

/**
 * Estimate fuel consumption (litres) and cost from a route's distance string.
 */
export function estimateRouteFuelCost(
  distanceText: string,
  options: RouteFuelCostOptions = {},
): RouteFuelCostEstimate {
  const distanceKm = parseDistanceKm(distanceText);
  const litersPer100Km =
    options.litersPer100Km !== undefined &&
    Number.isFinite(options.litersPer100Km) &&
    options.litersPer100Km > 0
      ? options.litersPer100Km
      : 7.5;
  const pricePerLiter =
    options.pricePerLiter !== undefined &&
    Number.isFinite(options.pricePerLiter) &&
    options.pricePerLiter >= 0
      ? options.pricePerLiter
      : 1.45;

  const liters = (distanceKm / 100) * litersPer100Km;
  return {
    distanceKm,
    estimatedLiters: Math.round(liters * 10) / 10,
    estimatedCost: Math.round(liters * pricePerLiter * 100) / 100,
  };
}

/**
 * Filter routes by target travel season (case-insensitive), matching year-round routes for any season.
 */
export function filterRoutesBySeason(catalog: readonly Route[], season: string): Route[] {
  const normalized = season.trim().toLowerCase();
  if (!normalized || normalized === "all") {
    return [...catalog];
  }

  return catalog.filter((route) => {
    const bestSeason = route.bestSeason.trim().toLowerCase();
    return (
      bestSeason.includes(normalized) ||
      bestSeason.includes("year-round") ||
      bestSeason.includes("all year")
    );
  });
}

/**
 * Resolve unique related routes from the catalog in order, skipping self-references and unknown IDs.
 */
export function findRelatedRoutes(
  catalog: readonly Route[],
  route: Pick<Route, "id" | "relatedRouteIds">,
): Route[] {
  if (!route.relatedRouteIds.length) {
    return [];
  }

  const byId = new Map(catalog.map((item) => [item.id, item]));
  const seen = new Set<string>([route.id]);
  const resolved: Route[] = [];

  for (const relatedId of route.relatedRouteIds) {
    const id = relatedId.trim();
    if (!id || seen.has(id)) continue;
    const match = byId.get(id);
    if (match) {
      seen.add(id);
      resolved.push(match);
    }
  }

  return resolved;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Compute great-circle (Haversine) distance in kilometres between two GPS coordinates.
 */
export function calculateHaversineKm(a: StopCoordinates, b: StopCoordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const distance = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.round(distance * 10) / 10;
}

/**
 * Compute straight-line distances (km) between consecutive route stops.
 */
export function estimateStopLegDistancesKm(stops: readonly Pick<Stop, "coordinates">[]): number[] {
  if (stops.length < 2) return [];
  const legs: number[] = [];
  for (let i = 0; i < stops.length - 1; i += 1) {
    legs.push(calculateHaversineKm(stops[i].coordinates, stops[i + 1].coordinates));
  }
  return legs;
}

/**
 * Compute geographic bounding box and midpoint across all stops for centering interactive maps.
 */
export function computeRouteMapBounds(stops: readonly Pick<Stop, "coordinates">[]): RouteMapBounds | null {
  if (stops.length === 0) return null;

  let minLat = stops[0].coordinates.lat;
  let maxLat = stops[0].coordinates.lat;
  let minLng = stops[0].coordinates.lng;
  let maxLng = stops[0].coordinates.lng;

  for (let i = 1; i < stops.length; i += 1) {
    const { lat, lng } = stops[i].coordinates;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  return {
    minLat,
    maxLat,
    minLng,
    maxLng,
    centerLat: Math.round(((minLat + maxLat) / 2) * 10000) / 10000,
    centerLng: Math.round(((minLng + maxLng) / 2) * 10000) / 10000,
  };
}

/**
 * Build a multi-stop Google Maps driving directions URL from a route's stop coordinates.
 */
export function buildGoogleMapsDirectionsUrl(stops: readonly Pick<Stop, "coordinates">[]): string | null {
  if (stops.length === 0) return null;
  const formatPoint = (point: StopCoordinates) => `${point.lat},${point.lng}`;

  if (stops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatPoint(stops[0].coordinates))}`;
  }

  const origin = formatPoint(stops[0].coordinates);
  const destination = formatPoint(stops[stops.length - 1].coordinates);
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "driving",
  });

  if (stops.length > 2) {
    const waypoints = stops
      .slice(1, -1)
      .map((stop) => formatPoint(stop.coordinates))
      .join("|");
    params.set("waypoints", waypoints);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Sum straight-line leg distances across consecutive stops (km, rounded to 1 decimal place).
 */
export function computeRouteGeoSpanKm(stops: readonly Pick<Stop, "coordinates">[]): number {
  const legs = estimateStopLegDistancesKm(stops);
  if (legs.length === 0) return 0;
  const total = legs.reduce((sum, leg) => sum + leg, 0);
  return Math.round(total * 10) / 10;
}

/**
 * Format a leg distance in kilometres into a readable metre or kilometre label.
 */
export function formatStopLegLabel(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return "0 m";
  }
  if (distanceKm < 1) {
    const meters = Math.round((distanceKm * 1000) / 10) * 10;
    return `${meters} m`;
  }
  return `${Math.round(distanceKm * 10) / 10} km`;
}

/**
 * Aggregate route count, stop count, total distance, categories, and difficulty counts across a catalog.
 */
export function summarizeRouteCatalog(catalog: readonly Route[]): RouteCatalogSummary {
  let totalStops = 0;
  let totalDistanceKm = 0;
  const categorySet = new Set<string>();
  const difficultyCounts: Record<string, number> = {};

  for (const route of catalog) {
    totalStops += route.stops.length;
    totalDistanceKm += parseDistanceKm(route.distance);
    const category = route.category.trim();
    if (category) categorySet.add(category);
    const difficulty = route.difficulty.trim();
    if (difficulty) {
      difficultyCounts[difficulty] = (difficultyCounts[difficulty] ?? 0) + 1;
    }
  }

  return {
    totalRoutes: catalog.length,
    totalStops,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b)),
    difficultyCounts,
  };
}

/**
 * Classify a route's trip pacing tier and average driving speed from active duration and distance.
 */
export function classifyRoutePacing(
  route: Pick<Route, "drivingTime" | "walkingTime" | "distance">,
): RoutePacingSummary {
  const totalActiveMinutes = estimateRouteTotalMinutes(route);
  const drivingMinutes = parseDurationMinutes(route.drivingTime);
  const distanceKm = parseDistanceKm(route.distance);

  const pacingTier: RoutePacingTier =
    totalActiveMinutes <= 240
      ? "Quick half-day"
      : totalActiveMinutes <= 420
        ? "Full-day scenic"
        : "Extended expedition";

  const averageSpeedKmh =
    drivingMinutes > 0 && distanceKm > 0
      ? Math.round((distanceKm / (drivingMinutes / 60)) * 10) / 10
      : null;

  return {
    totalActiveMinutes,
    distanceKm,
    pacingTier,
    averageSpeedKmh,
  };
}

/**
 * Build a combined route access, free-entry ratio, geo-span, and pacing profile for route cards.
 */
export function estimateRouteAccessProfile(
  route: Pick<Route, "stops" | "drivingTime" | "walkingTime" | "distance">,
): RouteAccessProfile {
  const highlights = summarizeStopAccessAndFees(route);
  const freeAccessRatioPct =
    highlights.totalStops > 0
      ? Math.round((highlights.freeStops / highlights.totalStops) * 100)
      : 0;
  const pacing = classifyRoutePacing(route);

  return {
    totalStops: highlights.totalStops,
    freeStops: highlights.freeStops,
    paidStops: highlights.paidStops,
    freeAccessRatioPct,
    isFreeEntryFriendly: highlights.totalStops > 0 && freeAccessRatioPct >= 50,
    geoSpanKm: computeRouteGeoSpanKm(route.stops),
    pacingTier: pacing.pacingTier,
  };
}

/**
 * Evaluate how well a route fits a target travel season along with year-round flexibility and free-entry status.
 */
export function evaluateRouteSeasonFit(
  route: Pick<Route, "bestSeason" | "stops" | "drivingTime" | "walkingTime" | "distance">,
  targetSeason: string,
): RouteSeasonFit {
  const normalizedTarget = targetSeason.trim().toLowerCase();
  const normalizedBest = route.bestSeason.trim().toLowerCase();
  const isYearRound = normalizedBest.includes("year-round") || normalizedBest.includes("all year");
  const directMatch = Boolean(normalizedTarget) && normalizedBest.includes(normalizedTarget);

  let fitLevel: SeasonFitLevel = "off-peak";
  if (!normalizedTarget || normalizedTarget === "all" || directMatch) {
    fitLevel = "ideal";
  } else if (isYearRound) {
    fitLevel = "adaptable";
  }

  const accessProfile = estimateRouteAccessProfile(route);
  return {
    targetSeason: targetSeason.trim() || "All",
    fitLevel,
    isYearRound,
    isFreeEntryFriendly: accessProfile.isFreeEntryFriendly,
  };
}

/**
 * Assess how suitable a route is for family and casual travelers based on difficulty, walking load, and entry access.
 */
export function evaluateRouteFamilySuitability(
  route: Pick<Route, "difficulty" | "drivingTime" | "walkingTime" | "distance" | "stops">,
): RouteFamilySuitability {
  const drivingMinutes = parseDurationMinutes(route.drivingTime);
  const walkingMinutes = parseDurationMinutes(route.walkingTime);
  const totalActiveMinutes = drivingMinutes + walkingMinutes;
  const walkingSharePct =
    totalActiveMinutes > 0 ? Math.round((walkingMinutes / totalActiveMinutes) * 100) : 0;
  const accessProfile = estimateRouteAccessProfile(route);
  const difficulty = route.difficulty.trim().toLowerCase();

  let suitabilityTier: FamilySuitabilityTier = "moderate-pace";
  if (difficulty === "challenging" || walkingMinutes > 180 || totalActiveMinutes > 540) {
    suitabilityTier = "adventurous";
  } else if (difficulty === "easy" && walkingMinutes <= 120) {
    suitabilityTier = "family-friendly";
  }

  return {
    suitabilityTier,
    walkingSharePct,
    isFreeEntryFriendly: accessProfile.isFreeEntryFriendly,
    totalActiveMinutes,
  };
}

/**
 * Estimate combined fuel cost and stop entry-fee bounds (TRY) for a route itinerary.
 */
export function estimateRouteBudgetBreakdown(
  route: Pick<Route, "distance" | "stops">,
  fuelOptions: RouteFuelCostOptions = {},
): RouteBudgetBreakdown {
  const fuel = estimateRouteFuelCost(route.distance, fuelOptions);
  let minEntryFeesTry = 0;
  let maxEntryFeesTry = 0;
  let freeStopCount = 0;
  let paidStopCount = 0;

  for (const stop of route.stops) {
    const normalizedFee = stop.fee.trim().toLowerCase();
    if (!normalizedFee || normalizedFee.includes("free")) {
      freeStopCount += 1;
      continue;
    }
    paidStopCount += 1;
    const matches = normalizedFee.match(/\d+(?:\.\d+)?/g);
    if (matches && matches.length > 0) {
      const nums = matches.map((val) => Number.parseFloat(val)).filter((n) => Number.isFinite(n));
      if (nums.length > 0) {
        minEntryFeesTry += Math.min(...nums);
        maxEntryFeesTry += Math.max(...nums);
      }
    }
  }

  let budgetTier: RouteBudgetBreakdown["budgetTier"] = "moderate";
  if (maxEntryFeesTry <= 100 && fuel.estimatedCost <= 25) {
    budgetTier = "budget-friendly";
  } else if (maxEntryFeesTry >= 350 || fuel.estimatedCost >= 45) {
    budgetTier = "premium";
  }

  return {
    fuelCost: fuel.estimatedCost,
    minEntryFeesTry: Math.round(minEntryFeesTry * 100) / 100,
    maxEntryFeesTry: Math.round(maxEntryFeesTry * 100) / 100,
    freeStopCount,
    paidStopCount,
    budgetTier,
  };
}
