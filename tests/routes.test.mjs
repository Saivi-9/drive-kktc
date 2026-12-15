import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_ROUTES,
  buildRouteDetailPath,
  extractRouteSlug,
  getCanonicalRouteUrl,
  getRoutePathDepth,
  hasRouteQueryParam,
  isRouteActive,
  isValidRouteSlug,
  mergeRouteQueryParams,
  removeRouteQueryParams,
} from "../src/constants/routes.ts";

test("buildRouteDetailPath and extractRouteSlug round-trip slugs safely", () => {
  const path = buildRouteDetailPath("  karpaz-peninsula ");
  assert.equal(path, "/routes/karpaz-peninsula");
  assert.equal(extractRouteSlug(`${path}?tab=stops#map`), "karpaz-peninsula");
  assert.equal(extractRouteSlug(APP_ROUTES.ROUTES), null);
});

test("isRouteActive and getRoutePathDepth evaluate normalized paths", () => {
  assert.equal(isRouteActive("/routes/coastal-castles?view=map", APP_ROUTES.ROUTES), true);
  assert.equal(isRouteActive("/routes", APP_ROUTES.HOME), false);
  assert.equal(isRouteActive("/", APP_ROUTES.HOME), true);
  assert.equal(getRoutePathDepth("/"), 0);
  assert.equal(getRoutePathDepth("/routes/coastal-castles/?q=1#top"), 2);
});

test("mergeRouteQueryParams, removeRouteQueryParams, and hasRouteQueryParam manage query state", () => {
  const updated = mergeRouteQueryParams("/routes?difficulty=Easy#list", {
    category: "Coastline",
    difficulty: null,
  });
  assert.equal(updated, "/routes?category=Coastline#list");
  assert.equal(hasRouteQueryParam(updated, "category"), true);
  assert.equal(hasRouteQueryParam(updated, "difficulty"), false);
  assert.equal(removeRouteQueryParams(updated, ["category"]), "/routes#list");
});

test("isValidRouteSlug and getCanonicalRouteUrl validate slugs and canonical URLs", () => {
  assert.equal(isValidRouteSlug("kyrenia-mountain-loop"), true);
  assert.equal(isValidRouteSlug("bad/slug"), false);
  assert.equal(isValidRouteSlug("  "), false);
  assert.equal(
    getCanonicalRouteUrl("https://drivekktc.com/", "/routes/coastal-castles/?utm=1#stops"),
    "https://drivekktc.com/routes/coastal-castles",
  );
});
