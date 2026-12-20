import type { Route } from "../types/route.ts";

export type RouteCatalogSortKey = "duration" | "distance" | "title";

export interface RouteCatalogQuery {
  search?: string;
  category?: string;
  difficulty?: string;
  sortKey?: RouteCatalogSortKey;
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
  const sortKey = query.sortKey ?? "duration";

  return catalog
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
