/**
 * Addresses of the old WordPress site that Google still knows (seen in Search Console, Nov 2026) and that have no
 * page of their own here: each gets a permanent (301) redirect to the closest page. Truly unknown addresses stay a
 * real 404, because sending every error to the home page is treated by Google as a "soft 404".
 */

/** The page an old address moves to, or null when it is not an old-site address. `pathname` may be percent-encoded. */
export function oldSiteRedirect(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    path = pathname;
  }
  path = path.replace(/\/+$/, "") || "/";
  const lower = path.toLowerCase();

  // RSS feeds: /feed, /comments/feed, and /<anything>/feed go to the page the feed belonged to.
  if (lower === "/feed" || lower === "/comments/feed") return "/";
  if (lower.endsWith("/feed")) {
    const parent = path.slice(0, -"/feed".length) || "/";
    // "//host/feed" would point to another site: never redirect outside.
    if (parent.startsWith("//") || parent.includes("\\")) return "/";
    return oldSiteRedirect(parent) ?? parent;
  }

  // The old catalogue PDFs: the models now live in the shop (the fridge catalogue in its category).
  if (/^\/wp-content\/uploads\/.+\.pdf$/i.test(path)) return path.includes("מקרר") ? "/חנות?cat=fridge" : "/חנות";
  // Anything else of WordPress itself (theme files, images, plugins, the REST API).
  if (/^\/(wp-content|wp-includes|wp-json)(\/|$)/i.test(path)) return "/";

  // Blog archives: categories, tags, paging.
  if (/^\/(category|tag)(\/|$)/i.test(path)) return "/מאמרים";
  if (/^\/מאמרים\/(page\/)?\d+$/.test(path)) return "/מאמרים";
  if (/^\/page\/\d+$/i.test(path)) return "/";
  if (/^\/author(\/|$)/i.test(path)) return "/";

  // The old product plugin and shop pages.
  if (/^\/upcp-product-category\/טפטים-לדלתות$/.test(path)) return "/חנות?cat=door";
  if (/^\/(upcp[-_]product(-category)?|product-category|shop|cart|checkout|my-account)(\/|$)/i.test(path)) return "/חנות";

  // The old PVC rugs landing page: the rugs now live in the shop (its route redirects too; listed here so the
  // address with a trailing slash also moves in one step).
  if (/^\/שטיחי-pvc-מעוצבים$/i.test(path)) return "/חנות?cat=pvc_rug";

  // Old English landing pages that Google still crawls (reported as 404 in Search Console, Nov 2026).
  if (/^\/carpets$/i.test(path)) return "/חנות?cat=pvc_rug";
  if (/^\/kitchenswrap$/i.test(path)) return "/ציפוי-מטבחים";

  // Old one-off pages.
  if (/^\/(thanks|thank-you|תודה|contact|צור-קשר)$/i.test(path)) return "/";

  return null;
}

/**
 * The redirect target with the visitor's own query string. An ad click lands with "?gclid=…" (and utm tags), and a
 * redirect that drops it loses the ad. Parameters the target already sets ("?cat=pvc_rug") win.
 */
export function keepSearch(target: string, search = ""): string {
  const [path = "", own = ""] = target.split("?");
  const params = new URLSearchParams(search);
  new URLSearchParams(own).forEach((value, key) => params.set(key, value));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The redirect target as an encoded href the router can send. */
export const encodeTarget = (target: string) => {
  const [p, q] = target.split("?");
  return encodeURI(p) + (q ? `?${q}` : "");
};

/**
 * An address that ends with "/" (every old WordPress address did): one permanent (301) move, straight to its final
 * page — the old-site target when it has one, otherwise the same address without the slash (the one the site
 * serves and every canonical uses). The home page "/" is left alone. `search` is kept ("?cat=door").
 */
export function slashRedirect(pathname: string, search = ""): string | null {
  if (pathname === "/" || !pathname.endsWith("/")) return null;
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    path = pathname;
  }
  const base = path.replace(/\/+$/, "") || "/";
  if (base.startsWith("//") || base.includes("\\")) return "/";
  const old = oldSiteRedirect(base);
  if (old) return encodeTarget(keepSearch(old, search));
  return encodeTarget(base) + (search && search !== "?" ? (search.startsWith("?") ? search : `?${search}`) : "");
}
