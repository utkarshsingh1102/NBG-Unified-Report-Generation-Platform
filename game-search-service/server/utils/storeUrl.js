// Detect and parse App Store / Google Play store links into a normalized
// { store, id, country } descriptor so we can fetch the exact app by id.

function isHttpUrl(input) {
  return typeof input === 'string' && /^https?:\/\//i.test(input.trim());
}

/**
 * Parse a store URL.
 *   App Store : https://apps.apple.com/us/app/clash-of-clans/id529479190
 *               https://apps.apple.com/app/id529479190
 *               https://itunes.apple.com/us/app/.../id529479190?mt=8
 *   Play Store: https://play.google.com/store/apps/details?id=com.supercell.clashofclans&hl=en
 *
 * Returns { store: 'appStore'|'playStore', id, country } or null if not a
 * recognized store URL.
 */
function parseStoreUrl(input) {
  if (!isHttpUrl(input)) return null;

  let url;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();

  // Apple App Store — numeric track id lives in the path as "/id<digits>".
  if (host.endsWith('apple.com')) {
    const m = url.pathname.match(/\/id(\d+)/);
    if (!m) return null;
    const firstSeg = url.pathname.split('/').filter(Boolean)[0] || '';
    const country = /^[a-z]{2}$/i.test(firstSeg) ? firstSeg.toUpperCase() : 'US';
    return { store: 'appStore', id: m[1], country };
  }

  // Google Play — package name is the "id" query param.
  if (host.endsWith('play.google.com')) {
    const id = url.searchParams.get('id');
    if (!id) return null;
    const country = url.searchParams.get('gl') || undefined;
    return { store: 'playStore', id, country };
  }

  return null;
}

module.exports = { parseStoreUrl, isHttpUrl };
