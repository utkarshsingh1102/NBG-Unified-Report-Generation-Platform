// AppMagic enrichment for App Store apps.
//
// AppMagic (appmagic.rocks) exposes a public JSON API that backs its app pages.
// Given an App Store numeric id it returns the name, publisher, icon, rating,
// review count, description AND screenshots — including screenshots that the
// iTunes API sometimes omits. No auth/cookies are required, so we call it
// directly over HTTP (no headless browser needed).
//
//   POST https://appmagic.rocks/api/v2/applications/app-info
//   body: { store: 2, storeApplicationID: "<id>", country: "US" }   (store 2 = App Store)

const APP_INFO_URL = 'https://appmagic.rocks/api/v2/applications/app-info';
const STORE_APPSTORE = 2;

// AppMagic mzstatic thumbnails end with "/0x<height>h.jpg". Bump to a crisper
// height so the screenshots/icon are usable at display size.
function bumpResolution(url) {
  if (typeof url !== 'string') return url;
  return url.replace(/\/0x\d+h\.jpg$/i, '/0x1080h.jpg');
}

async function lookupAppMagicAppStore(numericId, country = 'US') {
  const response = await fetch(APP_INFO_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://appmagic.rocks',
      referer: 'https://appmagic.rocks/',
      'user-agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({
      store: STORE_APPSTORE,
      storeApplicationID: String(numericId),
      country: country || 'US'
    })
  });

  if (!response.ok) {
    throw new Error(`AppMagic app-info responded with ${response.status}`);
  }

  const json = await response.json();
  const d = json && json.data;
  if (!d || !d.name) return { found: false };

  const screenshots = Array.isArray(d.screenshot_urls)
    ? d.screenshot_urls.map(bumpResolution).slice(0, 3)
    : [];

  return {
    found: true,
    name: d.name,
    publisher: d.publisher_name || '',
    icon: bumpResolution(d.icon_url),
    screenshots,
    rating: typeof d.rating === 'number' ? d.rating : null,
    ratingCount: typeof d.reviews === 'number' ? d.reviews : 0,
    genre: 'Game',
    storeUrl: d.application_url || `https://apps.apple.com/app/id${numericId}`,
    // Extra detail AppMagic provides (not shown by the current card, but handy
    // for consumers of the API):
    description: d.description || '',
    subtitle: d.subtitle || ''
  };
}

module.exports = { lookupAppMagicAppStore };
