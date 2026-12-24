import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router-dom";
import { routes } from "../../data/routes";
import {
  classifyRoutePacing,
  estimateRouteAccessProfile,
  estimateRouteFuelCost,
  filterAndSortRoutes,
  summarizeRouteCatalog,
  summarizeStopAccessAndFees,
  type RouteCatalogSortKey,
} from "../../lib/itinerary";
import Container from "../../components/ui/Container";
import SectionTitle from "../../components/ui/SectionTitle";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

const difficulties = ["Easy", "Moderate", "Hard"];
const seasons = ["All", "Spring", "Summer", "Autumn", "Winter", "Year-round"];
const categories = Array.from(new Set(routes.map((route) => route.category)));

export default function RoutesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [season, setSeason] = useState("All");
  const [showMap, setShowMap] = useState(false);
  const [sortKey, setSortKey] = useState<RouteCatalogSortKey>("duration");

  const hasActiveFilters = search.trim() !== "" || category !== "All" || difficulty !== "All" || season !== "All";

  const filteredRoutes = useMemo(() => {
    return filterAndSortRoutes(routes, {
      search,
      category,
      difficulty,
      season,
      sortKey,
    });
  }, [search, category, difficulty, season, sortKey]);

  const catalogSummary = useMemo(() => summarizeRouteCatalog(filteredRoutes), [filteredRoutes]);

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setDifficulty("All");
    setSeason("All");
  };

  return (
    <main className="bg-slate-50 text-slate-900">
      <Helmet>
        <title>Routes | Drive KKTC</title>
        <meta
          name="description"
          content="Browse premium Northern Cyprus driving routes, compare distance, difficulty, and itinerary highlights before you plan your next trip."
        />
      </Helmet>
      <Container className="py-24">
        <SectionTitle title="Routes" subtitle="Discover your next drive" />
        <p className="mt-4 max-w-3xl text-slate-600 leading-8">
          Search by route experience, difficulty, duration, or scenic mood to plan a road trip that fits your pace and travel style.
        </p>

        <div className="mt-12 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <Card className="rounded-[2rem] p-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search routes"
                  aria-label="Search routes"
                  className="rounded-3xl border border-slate-200 bg-white px-5 py-4 outline-none focus:border-[#0F4C81] focus:ring-2 focus:ring-[#0F4C81]/20"
                />
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Filter by category"
                  className="rounded-3xl border border-slate-200 bg-white px-5 py-4 outline-none focus:border-[#0F4C81] focus:ring-2 focus:ring-[#0F4C81]/20"
                >
                  <option>All</option>
                  {categories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <select
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value)}
                  aria-label="Filter by difficulty"
                  className="rounded-3xl border border-slate-200 bg-white px-5 py-4 outline-none focus:border-[#0F4C81] focus:ring-2 focus:ring-[#0F4C81]/20"
                >
                  <option>All</option>
                  {difficulties.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <select
                  value={season}
                  onChange={(event) => setSeason(event.target.value)}
                  aria-label="Filter by season"
                  className="rounded-3xl border border-slate-200 bg-white px-5 py-4 outline-none focus:border-[#0F4C81] focus:ring-2 focus:ring-[#0F4C81]/20"
                >
                  {seasons.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-sm text-slate-600">Sort by</div>
                  <Button variant="outline" className={sortKey === "duration" ? "pointer-events-none bg-[#0F4C81] text-white" : ""} onClick={() => setSortKey("duration")}>
                    Duration
                  </Button>
                  <Button variant="outline" className={sortKey === "distance" ? "pointer-events-none bg-[#0F4C81] text-white" : ""} onClick={() => setSortKey("distance")}>Distance</Button>
                  <Button variant="outline" className={sortKey === "title" ? "pointer-events-none bg-[#0F4C81] text-white" : ""} onClick={() => setSortKey("title")}>Name</Button>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <span>
                    Showing {filteredRoutes.length} of {routes.length} ({catalogSummary.totalStops} stops · {catalogSummary.totalDistanceKm} km)
                  </span>
                  {hasActiveFilters ? (
                    <Button variant="outline" onClick={resetFilters}>Reset filters</Button>
                  ) : null}
                </div>
              </div>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-[#0F4C81]">Map view</p>
                <p className="mt-2 text-slate-600">Toggle an interactive preview of route start points.</p>
              </div>
              <Button variant="secondary" onClick={() => setShowMap((visible) => !visible)}>
                {showMap ? "Hide map" : "Show map"}
              </Button>
            </div>

            {showMap ? (
              <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
                <MapContainer center={[35.35, 33.52]} zoom={9} className="h-[420px] w-full">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {routes.map((route) => (
                    <Marker
                      key={route.id}
                      position={[route.stops[0].coordinates.lat, route.stops[0].coordinates.lng]}
                    >
                      <Popup>
                        <div className="max-w-xs">
                          <p className="font-semibold">{route.title}</p>
                          <p className="text-sm text-slate-600">{route.overview}</p>
                          <Link to={`/routes/${route.slug}`} className="text-sm text-[#0F4C81] underline">View route</Link>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
            ) : null}

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <p className="text-sm uppercase tracking-[0.35em] text-[#0F4C81]">Quick tips</p>
              <ul className="mt-5 space-y-4 text-slate-600">
                <li>Search by route theme or travel mood to find the right experience.</li>
                <li>Use the map view for a quick geographical overview of route starts.</li>
                <li>Open detail pages for full itineraries, stops, and travel advice.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-8">
            {filteredRoutes.map((route) => (
              <Card key={route.id} className="rounded-[2rem] overflow-hidden p-0 shadow-xl">
                <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="h-72 bg-cover bg-center" style={{ backgroundImage: `url(${route.heroImage})` }} />
                  <div className="p-8">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-[#F8E9B8]/20 px-3 py-1 text-xs uppercase tracking-[0.24em] text-[#0F4C81]">{route.category}</span>
                      {route.tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{tag}</span>
                      ))}
                    </div>
                    <h2 className="mt-5 text-3xl font-semibold text-slate-950">{route.title}</h2>
                    <p className="mt-4 text-slate-600 leading-7">{route.overview}</p>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 text-sm text-slate-600">
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="font-semibold text-slate-900">Distance</p>
                        <p className="mt-1">
                          {route.distance} (~{estimateRouteFuelCost(route.distance).estimatedLiters.toFixed(1)} L)
                        </p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="font-semibold text-slate-900">Best season</p>
                        <p className="mt-1">
                          {route.bestSeason} · {summarizeStopAccessAndFees(route).totalStops} stops
                        </p>
                      </div>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link to={`/routes/${route.slug}`}>
                        <Button>View route</Button>
                      </Link>
                      <span className="inline-flex items-center rounded-3xl bg-slate-100 px-4 py-2 text-sm text-slate-600">{route.duration}</span>
                      <span className="inline-flex items-center rounded-3xl bg-[#0F4C81]/10 px-4 py-2 text-sm text-[#0F4C81]">
                        {classifyRoutePacing(route).pacingTier}
                      </span>
                      {estimateRouteAccessProfile(route).isFreeEntryFriendly ? (
                        <span className="inline-flex items-center rounded-3xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
                          Free-entry friendly
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
            {filteredRoutes.length === 0 ? <p className="rounded-[2rem] border border-slate-200 bg-white p-10 text-slate-600">No routes match your filters. Adjust search or category to explore more.</p> : null}
          </div>
        </div>
      </Container>
    </main>
  );
}
