const { pickBestCandidate } = require('../utils/match');

let gplayPromise;

function getGplay() {
  if (!gplayPromise) {
    gplayPromise = import('google-play-scraper').then((m) => m.default || m);
  }
  return gplayPromise;
}

const GAME_GENRE_KEYWORDS = [
  'GAME',
  'ACTION',
  'ADVENTURE',
  'PUZZLE',
  'STRATEGY',
  'RACING',
  'SPORTS',
  'ARCADE',
  'ROLE PLAYING',
  'SIMULATION',
  'CARD',
  'CASINO',
  'BOARD',
  'TRIVIA',
  'WORD',
  'MUSIC',
  'CASUAL'
];

function isGameCategory(app) {
  const blob = [app.genreId, app.genre]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();
  return GAME_GENRE_KEYWORDS.some((kw) => blob.includes(kw));
}

function normalizePlayStoreResult(match) {
  const screenshots = Array.isArray(match.screenshots)
    ? match.screenshots.slice(0, 2)
    : [];

  return {
    found: true,
    name: match.title,
    publisher: match.developer,
    icon: match.icon,
    screenshots,
    rating: typeof match.score === 'number' ? match.score : null,
    ratingCount: typeof match.ratings === 'number' ? match.ratings : 0,
    genre: match.genre || 'Game',
    storeUrl: match.url
  };
}

async function searchPlayStore(name) {
  const gplay = await getGplay();

  const searchResults = await gplay.search({ term: name, num: 5 });
  if (!Array.isArray(searchResults) || searchResults.length === 0) {
    return { found: false };
  }

  const candidates = [];
  for (const result of searchResults) {
    try {
      const detail = await gplay.app({ appId: result.appId });
      candidates.push(detail);
    } catch (err) {
      console.warn(`Play Store: failed to fetch ${result.appId}:`, err.message);
    }
  }

  if (candidates.length === 0) return { found: false };

  const match = pickBestCandidate(candidates, name, {
    isGame: isGameCategory,
    getName: (a) => a.title
  });

  if (!match) return { found: false };

  return normalizePlayStoreResult(match);
}

// Direct lookup by Play Store package name (from a pasted link). The user picked
// the app explicitly, so we skip the game-category filter and return it as-is.
async function lookupPlayStoreById(appId, country) {
  const gplay = await getGplay();
  try {
    const detail = await gplay.app({ appId, country: country || 'us' });
    return normalizePlayStoreResult(detail);
  } catch (err) {
    console.warn(`Play Store: failed to fetch by id ${appId}:`, err.message);
    return { found: false };
  }
}

module.exports = { searchPlayStore, lookupPlayStoreById };
