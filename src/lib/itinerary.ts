import type { Route } from "../types/route.ts";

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
