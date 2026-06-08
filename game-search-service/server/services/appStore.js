const { pickBestCandidate } = require('../utils/match');

const GAME_GENRES = [
  'Games',
  'Action',
  'Adventure',
  'Puzzle',
  'Strategy',
  'Racing',
  'Sports',
  'Arcade',
  'Role Playing',
  'Simulation',
  'Card',
  'Casino',
  'Board',
  'Family',
  'Music',
  'Trivia',
  'Word'
];

function isGameGenre(genreName) {
  if (!genreName) return false;
  const lower = genreName.toLowerCase();
  return GAME_GENRES.some((g) => lower.includes(g.toLowerCase()));
}

function isAppStoreGame(r) {
  if (isGameGenre(r.primaryGenreName)) return true;
  return Array.isArray(r.genres) && r.genres.some((g) => isGameGenre(g));
}

function normalizeAppStoreResult(match) {
  // Prefer iPhone screenshots, fall back to iPad ones (some apps only ship iPad).
  const screenshots = [
    ...(Array.isArray(match.screenshotUrls) ? match.screenshotUrls : []),
    ...(Array.isArray(match.ipadScreenshotUrls) ? match.ipadScreenshotUrls : [])
  ].slice(0, 2);

  return {
    found: true,
    name: match.trackName,
    publisher: match.artistName,
    icon: match.artworkUrl512 || match.artworkUrl100 || match.artworkUrl60,
    screenshots,
    rating: typeof match.averageUserRating === 'number' ? match.averageUserRating : null,
    ratingCount:
      typeof match.userRatingCount === 'number' ? match.userRatingCount : 0,
    genre: match.primaryGenreName || 'Game',
    storeUrl: match.trackViewUrl
  };
}

async function searchAppStore(name) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    name
  )}&entity=software&media=software&limit=5`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`iTunes API responded with ${response.status}`);
  }

  const data = await response.json();
  const results = Array.isArray(data.results) ? data.results : [];
  if (results.length === 0) return { found: false };

  const match = pickBestCandidate(results, name, {
    isGame: isAppStoreGame,
    getName: (r) => r.trackName
  });

  if (!match) return { found: false };

  return normalizeAppStoreResult(match);
}

// Direct lookup by App Store track id (from a pasted link). The user picked the
// app explicitly, so we skip the game-genre filter and return it as-is.
async function lookupAppStoreById(id, country = 'US') {
  const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(
    id
  )}&country=${encodeURIComponent(country)}&entity=software`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`iTunes lookup API responded with ${response.status}`);
  }

  const data = await response.json();
  const results = Array.isArray(data.results) ? data.results : [];
  const match =
    results.find((r) => r.wrapperType === 'software' || r.kind === 'software') ||
    results[0];

  if (!match) return { found: false };

  return normalizeAppStoreResult(match);
}

module.exports = { searchAppStore, lookupAppStoreById };
