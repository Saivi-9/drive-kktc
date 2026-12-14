/**
 * Application Route Path Constants & Navigation Helpers
 */
export const APP_ROUTES = {
  HOME: "/",
  ROUTES: "/routes",
  ROUTE_DETAIL: "/routes/:slug",
  ABOUT: "/about",
  EXPLORE: "/explore",
  CONTACT: "/contact",
} as const;

export type AppRouteKey = keyof typeof APP_ROUTES;
export type AppRoutePath = (typeof APP_ROUTES)[AppRouteKey];

export function buildRouteDetailPath(slug: string): string {
  return `/routes/${encodeURIComponent(slug.trim())}`;
}

export function normalizeRoutePath(pathname: string): string {
  const trimmed = pathname.trim().replace(/\/+$/, "");
  return trimmed.startsWith("/") ? trimmed || "/" : `/${trimmed}`;
}

export function extractRouteSlug(pathname: string): string | null {
  const normalized = stripRouteQueryAndHash(pathname);
  const prefix = `${APP_ROUTES.ROUTES}/`;
  if (!normalized.startsWith(prefix)) {
    return null;
  }
  const rawSlug = normalized.slice(prefix.length).split("/")[0];
  if (!rawSlug) {
    return null;
  }
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

export function isRouteActive(currentPathname: string, targetRoute: string): boolean {
  const normalizedCurrent = stripRouteQueryAndHash(currentPathname);
  const normalizedTarget = stripRouteQueryAndHash(targetRoute);
  if (normalizedTarget === APP_ROUTES.HOME) {
    return normalizedCurrent === APP_ROUTES.HOME;
  }
  return (
    normalizedCurrent === normalizedTarget ||
    normalizedCurrent.startsWith(`${normalizedTarget}/`)
  );
}

export function buildRoutePathWithQuery(
  basePath: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  const normalizedBase = stripRouteQueryAndHash(basePath);
  if (!params) {
    return normalizedBase;
  }
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value).trim());
    }
  }
  const queryString = searchParams.toString();
  return queryString ? `${normalizedBase}?${queryString}` : normalizedBase;
}

export function isRouteDetailPath(pathname: string): boolean {
  const slug = extractRouteSlug(pathname);
  return slug !== null && slug.trim().length > 0;
}

const STATIC_APP_ROUTES: ReadonlySet<string> = new Set([
  APP_ROUTES.HOME,
  APP_ROUTES.ROUTES,
  APP_ROUTES.ABOUT,
  APP_ROUTES.EXPLORE,
  APP_ROUTES.CONTACT,
]);

export function isKnownStaticRoute(pathname: string): boolean {
  return STATIC_APP_ROUTES.has(stripRouteQueryAndHash(pathname));
}

export function isValidAppRoute(pathname: string): boolean {
  return isKnownStaticRoute(pathname) || isRouteDetailPath(pathname);
}

export function getParentRoutePath(pathname: string): AppRoutePath {
  if (isRouteDetailPath(pathname)) {
    return APP_ROUTES.ROUTES;
  }
  return APP_ROUTES.HOME;
}

export function getRouteBreadcrumbPaths(pathname: string): AppRoutePath[] {
  const normalized = stripRouteQueryAndHash(pathname);
  if (normalized === APP_ROUTES.HOME) {
    return [APP_ROUTES.HOME];
  }
  if (isRouteDetailPath(normalized)) {
    return [APP_ROUTES.HOME, APP_ROUTES.ROUTES, APP_ROUTES.ROUTE_DETAIL];
  }
  if (isKnownStaticRoute(normalized)) {
    return [APP_ROUTES.HOME, normalized as AppRoutePath];
  }
  return [APP_ROUTES.HOME];
}

/** Strip query string and hash fragment from a URL/path and normalize leading/trailing slashes. */
export function stripRouteQueryAndHash(pathname: string): string {
  const withoutHash = pathname.split("#")[0] ?? "";
  const withoutQuery = withoutHash.split("?")[0] ?? "";
  return normalizeRoutePath(withoutQuery);
}

/** Extract query parameters from a route path or URL string. */
export function extractRouteQueryParams(pathname: string): Record<string, string> {
  const withoutHash = pathname.split("#")[0] ?? "";
  const queryIndex = withoutHash.indexOf("?");
  if (queryIndex === -1) {
    return {};
  }
  const searchParams = new URLSearchParams(withoutHash.slice(queryIndex + 1));
  return Object.fromEntries(searchParams.entries());
}

/** Extract the hash fragment (without the leading `#`) from a route path, or null if absent. */
export function getRouteHash(pathname: string): string | null {
  const hashIndex = pathname.indexOf("#");
  if (hashIndex === -1) {
    return null;
  }
  const fragment = pathname.slice(hashIndex + 1).trim();
  return fragment || null;
}

/** Compare two route paths after stripping query strings, hash fragments, and trailing slashes. */
export function isSameRoutePath(pathA: string, pathB: string): boolean {
  return stripRouteQueryAndHash(pathA) === stripRouteQueryAndHash(pathB);
}

/** Split a route pathname into normalized non-empty path segments. */
export function getRoutePathSegments(pathname: string): string[] {
  const clean = stripRouteQueryAndHash(pathname);
  return clean === "/" ? [] : clean.slice(1).split("/").filter(Boolean);
}

/** Merge new query parameters onto an existing route path, removing nullish or empty values. */
export function mergeRouteQueryParams(
  pathname: string,
  updates: Record<string, string | number | boolean | null | undefined>,
): string {
  const existing = extractRouteQueryParams(pathname);
  const merged: Record<string, string | number | boolean | null | undefined> = { ...existing, ...updates };
  const hash = getRouteHash(pathname);
  const nextPath = buildRoutePathWithQuery(pathname, merged);
  return hash ? `${nextPath}#${hash}` : nextPath;
}

/** Replace or remove the hash fragment on a route path while preserving its path and query string. */
export function buildRoutePathWithHash(pathname: string, hash: string | null | undefined): string {
  const existingParams = extractRouteQueryParams(pathname);
  const baseWithQuery = buildRoutePathWithQuery(pathname, existingParams);
  const normalizedHash = (hash ?? "").trim().replace(/^#+/, "");
  return normalizedHash ? `${baseWithQuery}#${normalizedHash}` : baseWithQuery;
}

/** Validate that a route slug is non-empty and contains only URL-friendly characters. */
export function isValidRouteSlug(slug: string): boolean {
  const trimmed = slug.trim();
  return trimmed.length > 0 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(trimmed);
}

/** Remove one or more query parameter keys from a route path while preserving remaining params and hash. */
export function removeRouteQueryParams(pathname: string, keysToRemove: readonly string[]): string {
  const updates: Record<string, null> = {};
  for (const key of keysToRemove) {
    updates[key] = null;
  }
  return mergeRouteQueryParams(pathname, updates);
}

/** Build a canonical absolute URL by combining an origin with a normalized query-free, hash-free path. */
export function getCanonicalRouteUrl(origin: string, pathname: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, "");
  const cleanPath = stripRouteQueryAndHash(pathname);
  return `${cleanOrigin}${cleanPath}`;
}

/** Check whether a route path contains a specific query parameter key. */
export function hasRouteQueryParam(pathname: string, key: string): boolean {
  const trimmedKey = key.trim();
  if (!trimmedKey) return false;
  const params = extractRouteQueryParams(pathname);
  return Object.prototype.hasOwnProperty.call(params, trimmedKey);
}

/** Return the number of non-empty path segments for a normalized route path (0 for root "/"). */
export function getRoutePathDepth(pathname: string): number {
  return getRoutePathSegments(pathname).length;
}





