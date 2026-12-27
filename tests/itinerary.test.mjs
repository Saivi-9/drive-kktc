import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGoogleMapsDirectionsUrl,
  buildItineraryFilename,
  calculateHaversineKm,
  classifyRoutePacing,
  computeRouteGeoSpanKm,
  computeRouteMapBounds,
  estimateRouteAccessProfile,
  estimateRouteBudgetBreakdown,
  estimateRouteFuelCost,
  estimateRouteTotalMinutes,
  estimateStopLegDistancesKm,
  evaluateRouteFamilySuitability,
  evaluateRouteSeasonFit,
  filterAndSortRoutes,
  filterRoutesBySeason,
  findRelatedRoutes,
  formatMinutesLabel,
  formatRouteItineraryMarkdown,
  formatRouteShareSummary,
  formatStopLegLabel,
  parseDistanceKm,
  parseDurationMinutes,
  summarizeRouteCatalog,
  summarizeStopAccessAndFees,
} from "../src/lib/itinerary.ts";

const sampleRoute = {
  id: "coastal-castles",
  slug: "coastal-castles",
  title: "Coastal Castles & Seaside Villages",
  category: "History & Coast",
  themes: ["Culture", "Photography"],
  difficulty: "Easy",
  duration: "1 day",
  distance: "185 km",
  drivingTime: "5h 15m",
  walkingTime: "1h 30m",
  bestSeason: "Spring to Autumn",
  budget: "Moderate",
  elevation: "210 m",
  weather: "Sunny with sea breeze",
  heroImage: "https://example.com/hero.jpg",
  overview: "Trace the northern coast from Kyrenia harbour to quiet seaside villages.",
  highlights: ["Kyrenia harbour sunrise"],
  tags: ["Family", "Culture"],
  gallery: [],
  stops: [
    {
      id: "kyrenia-harbour",
      name: "Kyrenia Harbour",
      description: "Boats beneath castle walls.",
      coordinates: { lat: 35.3344, lng: 33.3209 },
      image: "https://example.com/harbour.jpg",
      hours: "Open all day",
      fee: "Free",
      parking: "Street parking nearby",
      access: "Accessible promenade",
      duration: "45 min",
      tips: ["Arrive early for peaceful light."],
      nearby: ["Kyrenia Castle"],
    },
  ],
  itinerary: [
    { time: "Morning", title: "Harbour stroll and breakfast" },
    { time: "Golden Hour", title: "Cape sunset" },
  ],
  facts: {
    stops: 1,
    photoSpots: 3,
    restaurants: 2,
    heritageSites: 1,
    fuelStops: 1,
  },
  travelTips: ["Carry cash for local village cafes."],
  relatedRouteIds: [],
};

test("parseDistanceKm parses integer, decimal, and invalid strings safely", () => {
  assert.equal(parseDistanceKm("185 km"), 185);
  assert.equal(parseDistanceKm(" 92.5 km "), 92.5);
  assert.equal(parseDistanceKm("unknown"), 0);
});

test("buildItineraryFilename normalizes route slugs safely", () => {
  assert.equal(buildItineraryFilename("coastal-castles"), "coastal-castles-itinerary.md");
  assert.equal(buildItineraryFilename("  Karpaz / Wild!! "), "karpaz-wild-itinerary.md");
  assert.equal(buildItineraryFilename("..."), "route-itinerary.md");
});

test("formatRouteShareSummary formats overview, stops, and optional share URL", () => {
  const withoutUrl = formatRouteShareSummary(sampleRoute);
  assert.match(withoutUrl, /Coastal Castles & Seaside Villages \(History & Coast\)/);
  assert.match(withoutUrl, /1\. Kyrenia Harbour \(45 min\)/);
  assert.equal(withoutUrl.includes("Route link:"), false);

  const withUrl = formatRouteShareSummary(sampleRoute, " https://drivekktc.com/routes/coastal-castles ");
  assert.match(withUrl, /Route link: https:\/\/drivekktc\.com\/routes\/coastal-castles/);
});

test("formatRouteItineraryMarkdown outputs structured Markdown sections", () => {
  const md = formatRouteItineraryMarkdown(sampleRoute);
  assert.match(md, /^# Coastal Castles & Seaside Villages/);
  assert.match(md, /## Route Timeline/);
  assert.match(md, /- \*\*Morning:\*\* Harbour stroll and breakfast/);
  assert.match(md, /### 1\. Kyrenia Harbour/);
  assert.match(md, /- \*\*Hours:\*\* Open all day/);
  assert.match(md, /## Travel Tips/);
  assert.match(md, /- Carry cash for local village cafes\./);
});

test("parseDurationMinutes parses hours, minutes, and invalid strings safely", () => {
  assert.equal(parseDurationMinutes("5h 15m"), 315);
  assert.equal(parseDurationMinutes("45 min"), 45);
  assert.equal(parseDurationMinutes("2.5 hours"), 150);
  assert.equal(parseDurationMinutes("  "), 0);
  assert.equal(parseDurationMinutes("varies"), 0);
});

test("estimateRouteTotalMinutes and formatMinutesLabel summarize total active time", () => {
  const totalMinutes = estimateRouteTotalMinutes(sampleRoute);
  assert.equal(totalMinutes, 405);
  assert.equal(formatMinutesLabel(totalMinutes), "6h 45m");
  assert.equal(formatMinutesLabel(45), "45m");
  assert.equal(formatMinutesLabel(120), "2h");
  assert.equal(formatMinutesLabel(-10), "0m");
});

test("filterAndSortRoutes filters and sorts numerically without mutating input", () => {
  const shortRoute = {
    ...sampleRoute,
    id: "karpaz-breeze",
    slug: "karpaz-breeze",
    title: "A Karpaz Breeze",
    category: "Nature",
    difficulty: "Moderate",
    distance: "80 km",
    drivingTime: "2h 0m",
    walkingTime: "30 min",
    overview: "Wild donkeys and quiet dunes.",
  };
  const catalog = [sampleRoute, shortRoute];

  assert.deepEqual(
    filterAndSortRoutes(catalog, { sortKey: "duration" }).map((r) => r.id),
    ["karpaz-breeze", "coastal-castles"],
  );
  assert.deepEqual(
    filterAndSortRoutes(catalog, { sortKey: "distance" }).map((r) => r.id),
    ["karpaz-breeze", "coastal-castles"],
  );
  assert.deepEqual(
    filterAndSortRoutes(catalog, { sortKey: "title" }).map((r) => r.id),
    ["karpaz-breeze", "coastal-castles"],
  );
  assert.deepEqual(
    filterAndSortRoutes(catalog, { search: "  dunes ", category: "Nature", difficulty: "Moderate" }).map((r) => r.id),
    ["karpaz-breeze"],
  );
  assert.deepEqual(
    catalog.map((r) => r.id),
    ["coastal-castles", "karpaz-breeze"],
  );
});

test("summarizeStopAccessAndFees counts free vs paid stops and total stop minutes", () => {
  const multiStopRoute = {
    stops: [
      ...sampleRoute.stops,
      {
        ...sampleRoute.stops[0],
        id: "bellapais-abbey",
        name: "Bellapais Abbey",
        fee: "70 TRY",
        duration: "1h 15m",
      },
    ],
  };

  assert.deepEqual(summarizeStopAccessAndFees(multiStopRoute), {
    totalStops: 2,
    freeStops: 1,
    paidStops: 1,
    totalStopMinutes: 120,
  });
  assert.deepEqual(summarizeStopAccessAndFees({ stops: [] }), {
    totalStops: 0,
    freeStops: 0,
    paidStops: 0,
    totalStopMinutes: 0,
  });
});

test("estimateRouteFuelCost parses distance strings and estimates liters and cost", () => {
  assert.deepEqual(estimateRouteFuelCost("100 km"), {
    distanceKm: 100,
    estimatedLiters: 7.5,
    estimatedCost: 10.88,
  });
  assert.deepEqual(
    estimateRouteFuelCost("200 km", { litersPer100Km: 6, pricePerLiter: 1.5 }),
    {
      distanceKm: 200,
      estimatedLiters: 12,
      estimatedCost: 18,
    },
  );
  assert.deepEqual(estimateRouteFuelCost("unknown"), {
    distanceKm: 0,
    estimatedLiters: 0,
    estimatedCost: 0,
  });
});

test("filterRoutesBySeason matches specific seasons and year-round routes without mutating input", () => {
  const yearRoundRoute = {
    ...sampleRoute,
    id: "nicosia-heritage",
    bestSeason: "Year-round",
  };
  const winterRoute = {
    ...sampleRoute,
    id: "mountain-mist",
    bestSeason: "Winter & Early Spring",
  };
  const catalog = [sampleRoute, yearRoundRoute, winterRoute];

  assert.equal(filterRoutesBySeason(catalog, "All").length, 3);
  assert.deepEqual(
    filterRoutesBySeason(catalog, "autumn").map((r) => r.id),
    ["coastal-castles", "nicosia-heritage"],
  );
  assert.deepEqual(
    filterRoutesBySeason(catalog, "Winter").map((r) => r.id),
    ["nicosia-heritage", "mountain-mist"],
  );
});

test("findRelatedRoutes resolves valid unique IDs in order and ignores self or missing IDs", () => {
  const routeB = { ...sampleRoute, id: "karpaz-wild", relatedRouteIds: [] };
  const routeC = { ...sampleRoute, id: "kyrenia-ridge", relatedRouteIds: [] };
  const routeA = {
    ...sampleRoute,
    id: "coastal-castles",
    relatedRouteIds: ["coastal-castles", "karpaz-wild", "missing", "karpaz-wild", " kyrenia-ridge "],
  };

  const related = findRelatedRoutes([routeA, routeB, routeC], routeA);
  assert.deepEqual(
    related.map((r) => r.id),
    ["karpaz-wild", "kyrenia-ridge"],
  );
  assert.deepEqual(findRelatedRoutes([routeA, routeB], routeB), []);
});

test("calculateHaversineKm and estimateStopLegDistancesKm compute straight-line stop distances", () => {
  const kyrenia = { lat: 35.3344, lng: 33.3209 };
  const bellapais = { lat: 35.3065, lng: 33.3547 };
  const famagusta = { lat: 35.125, lng: 33.9417 };

  assert.equal(calculateHaversineKm(kyrenia, kyrenia), 0);
  const leg1 = calculateHaversineKm(kyrenia, bellapais);
  assert.ok(leg1 > 4 && leg1 < 5, `expected ~4.4 km, got ${leg1}`);

  assert.deepEqual(estimateStopLegDistancesKm([]), []);
  assert.deepEqual(estimateStopLegDistancesKm([{ coordinates: kyrenia }]), []);

  const legs = estimateStopLegDistancesKm([
    { coordinates: kyrenia },
    { coordinates: bellapais },
    { coordinates: famagusta },
  ]);
  assert.equal(legs.length, 2);
  assert.equal(legs[0], leg1);
  assert.ok(legs[1] > 50 && legs[1] < 65, `expected ~57 km, got ${legs[1]}`);
});

test("computeRouteMapBounds calculates bounding box and geographic center", () => {
  assert.equal(computeRouteMapBounds([]), null);

  const bounds = computeRouteMapBounds([
    { coordinates: { lat: 35.1, lng: 33.2 } },
    { coordinates: { lat: 35.5, lng: 33.8 } },
    { coordinates: { lat: 35.3, lng: 33.4 } },
  ]);
  assert.deepEqual(bounds, {
    minLat: 35.1,
    maxLat: 35.5,
    minLng: 33.2,
    maxLng: 33.8,
    centerLat: 35.3,
    centerLng: 33.5,
  });
});

test("buildGoogleMapsDirectionsUrl handles empty, single, two-stop, and multi-waypoint routes", () => {
  assert.equal(buildGoogleMapsDirectionsUrl([]), null);

  const singleUrl = buildGoogleMapsDirectionsUrl([{ coordinates: { lat: 35.3344, lng: 33.3209 } }]);
  assert.equal(singleUrl, "https://www.google.com/maps/search/?api=1&query=35.3344%2C33.3209");

  const twoStopUrl = buildGoogleMapsDirectionsUrl([
    { coordinates: { lat: 35.3344, lng: 33.3209 } },
    { coordinates: { lat: 35.125, lng: 33.9417 } },
  ]);
  assert.ok(twoStopUrl);
  const twoParams = new URL(twoStopUrl).searchParams;
  assert.equal(twoParams.get("origin"), "35.3344,33.3209");
  assert.equal(twoParams.get("destination"), "35.125,33.9417");
  assert.equal(twoParams.get("waypoints"), null);
  assert.equal(twoParams.get("travelmode"), "driving");

  const multiUrl = buildGoogleMapsDirectionsUrl([
    { coordinates: { lat: 35.3344, lng: 33.3209 } },
    { coordinates: { lat: 35.3065, lng: 33.3547 } },
    { coordinates: { lat: 35.125, lng: 33.9417 } },
  ]);
  assert.ok(multiUrl);
  const multiParams = new URL(multiUrl).searchParams;
  assert.equal(multiParams.get("waypoints"), "35.3065,33.3547");
});

test("computeRouteGeoSpanKm, formatStopLegLabel, and summarizeRouteCatalog summarize geographic and catalog data", () => {
  const kyrenia = { lat: 35.3344, lng: 33.3209 };
  const bellapais = { lat: 35.3065, lng: 33.3547 };
  const famagusta = { lat: 35.125, lng: 33.9417 };

  assert.equal(computeRouteGeoSpanKm([]), 0);
  assert.equal(computeRouteGeoSpanKm([{ coordinates: kyrenia }]), 0);
  const span = computeRouteGeoSpanKm([
    { coordinates: kyrenia },
    { coordinates: bellapais },
    { coordinates: famagusta },
  ]);
  assert.ok(span > 60 && span < 70, `expected ~61.5 km, got ${span}`);

  assert.equal(formatStopLegLabel(-1), "0 m");
  assert.equal(formatStopLegLabel(Number.NaN), "0 m");
  assert.equal(formatStopLegLabel(0.453), "450 m");
  assert.equal(formatStopLegLabel(4.44), "4.4 km");

  const secondRoute = {
    ...sampleRoute,
    id: "karpaz-wild",
    category: "Nature",
    difficulty: "Moderate",
    distance: "95.5 km",
    bestSeason: "Year-round",
    stops: [...sampleRoute.stops, ...sampleRoute.stops],
  };

  assert.deepEqual(summarizeRouteCatalog([sampleRoute, secondRoute]), {
    totalRoutes: 2,
    totalStops: 3,
    totalDistanceKm: 280.5,
    categories: ["History & Coast", "Nature"],
    difficultyCounts: { Easy: 1, Moderate: 1 },
  });

  assert.deepEqual(
    filterAndSortRoutes([sampleRoute, secondRoute], { season: "Winter" }).map((r) => r.id),
    ["karpaz-wild"],
  );
});

test("classifyRoutePacing categorizes trip intensity and calculates average driving speed", () => {
  const halfDay = classifyRoutePacing({
    drivingTime: "2h",
    walkingTime: "1h 30m",
    distance: "100 km",
  });
  assert.deepEqual(halfDay, {
    totalActiveMinutes: 210,
    distanceKm: 100,
    pacingTier: "Quick half-day",
    averageSpeedKmh: 50,
  });

  const fullDay = classifyRoutePacing({
    drivingTime: "3h 30m",
    walkingTime: "2h 30m",
    distance: "175 km",
  });
  assert.equal(fullDay.pacingTier, "Full-day scenic");
  assert.equal(fullDay.averageSpeedKmh, 50);

  const expedition = classifyRoutePacing({
    drivingTime: "0m",
    walkingTime: "8h",
    distance: "0 km",
  });
  assert.equal(expedition.pacingTier, "Extended expedition");
  assert.equal(expedition.averageSpeedKmh, null);
});

test("estimateRouteAccessProfile aggregates stop access ratio, geo span, and pacing tier", () => {
  const freeFriendly = {
    ...sampleRoute,
    stops: [
      ...sampleRoute.stops,
      {
        ...sampleRoute.stops[0],
        id: "stop-2",
        fee: "50 TRY",
        coordinates: { lat: 35.3065, lng: 33.3547 },
      },
    ],
  };

  const profile = estimateRouteAccessProfile(freeFriendly);
  assert.equal(profile.totalStops, 2);
  assert.equal(profile.freeStops, 1);
  assert.equal(profile.paidStops, 1);
  assert.equal(profile.freeAccessRatioPct, 50);
  assert.equal(profile.isFreeEntryFriendly, true);
  assert.ok(profile.geoSpanKm > 4 && profile.geoSpanKm < 5);
  assert.equal(profile.pacingTier, "Full-day scenic");

  const emptyProfile = estimateRouteAccessProfile({
    ...sampleRoute,
    stops: [],
  });
  assert.equal(emptyProfile.freeAccessRatioPct, 0);
  assert.equal(emptyProfile.isFreeEntryFriendly, false);
  assert.equal(emptyProfile.geoSpanKm, 0);
});

test("evaluateRouteSeasonFit classifies ideal, adaptable year-round, and off-peak seasons", () => {
  const ideal = evaluateRouteSeasonFit(sampleRoute, "Spring");
  assert.equal(ideal.fitLevel, "ideal");
  assert.equal(ideal.isYearRound, false);
  assert.equal(ideal.isFreeEntryFriendly, true);

  const offPeak = evaluateRouteSeasonFit(sampleRoute, "Winter");
  assert.equal(offPeak.fitLevel, "off-peak");
  assert.equal(offPeak.targetSeason, "Winter");

  const yearRoundRoute = { ...sampleRoute, bestSeason: "Year-round" };
  const adaptable = evaluateRouteSeasonFit(yearRoundRoute, "Winter");
  assert.equal(adaptable.fitLevel, "adaptable");
  assert.equal(adaptable.isYearRound, true);
});

test("evaluateRouteFamilySuitability classifies family-friendly, moderate, and adventurous routes", () => {
  const family = evaluateRouteFamilySuitability(sampleRoute);
  assert.equal(family.suitabilityTier, "family-friendly");
  assert.equal(family.isFreeEntryFriendly, true);
  assert.equal(family.totalActiveMinutes, 405);
  assert.equal(family.walkingSharePct, 22);

  const moderate = evaluateRouteFamilySuitability({
    ...sampleRoute,
    difficulty: "Moderate",
  });
  assert.equal(moderate.suitabilityTier, "moderate-pace");

  const adventurous = evaluateRouteFamilySuitability({
    ...sampleRoute,
    difficulty: "Challenging",
    walkingTime: "3h 30m",
  });
  assert.equal(adventurous.suitabilityTier, "adventurous");
});

test("estimateRouteBudgetBreakdown aggregates fuel cost and entry-fee ranges", () => {
  const breakdown = estimateRouteBudgetBreakdown({
    distance: "100 km",
    stops: [
      { fee: "Free" },
      { fee: "50-100 TRY" },
      { fee: "150 TRY" },
    ],
  });
  assert.equal(breakdown.freeStopCount, 1);
  assert.equal(breakdown.paidStopCount, 2);
  assert.equal(breakdown.minEntryFeesTry, 200);
  assert.equal(breakdown.maxEntryFeesTry, 250);
  assert.ok(breakdown.fuelCost > 0);
  assert.equal(breakdown.budgetTier, "moderate");

  const budgetFriendly = estimateRouteBudgetBreakdown({
    distance: "40 km",
    stops: [{ fee: "Free" }, { fee: "Free" }],
  });
  assert.equal(budgetFriendly.budgetTier, "budget-friendly");
  assert.equal(budgetFriendly.maxEntryFeesTry, 0);
});
