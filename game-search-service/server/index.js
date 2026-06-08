require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { searchAppStore, lookupAppStoreById } = require('./services/appStore');
const { searchPlayStore, lookupPlayStoreById } = require('./services/playStore');
const { lookupAppMagicAppStore } = require('./services/appMagic');
const { parseStoreUrl } = require('./utils/storeUrl');

const app = express();
const PORT = process.env.PORT || 3001;

const rawOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const corsOrigin =
  rawOrigin === '*'
    ? true
    : rawOrigin.split(',').map((o) => o.trim()).filter(Boolean);

app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function safe(fn) {
  try {
    return await fn();
  } catch (err) {
    console.warn('lookup failed:', err.message);
    return { found: false };
  }
}

// Name search: query both stores in parallel.
async function lookupByName(query) {
  const [appStore, playStore] = await Promise.all([
    safe(() => searchAppStore(query)),
    safe(() => searchPlayStore(query))
  ]);
  return { appStore, playStore };
}

// Combine the iTunes result with AppMagic enrichment for an App Store app.
// iTunes is the reliable base (genre, rating); AppMagic supplies screenshots
// (and details) — notably for apps where the iTunes API has no screenshots.
function mergeAppStore(itunes, appmagic) {
  if (!itunes.found && !appmagic.found) return { found: false };
  const base = itunes.found ? { ...itunes } : { ...appmagic };

  if (appmagic.found) {
    // Prefer AppMagic screenshots (the reason we go to AppMagic at all); keep
    // whatever the base had as a fallback.
    if (Array.isArray(appmagic.screenshots) && appmagic.screenshots.length) {
      base.screenshots = appmagic.screenshots;
    }
    // Carry the extra detail AppMagic provides.
    if (appmagic.description) base.description = appmagic.description;
    if (appmagic.subtitle) base.subtitle = appmagic.subtitle;
    // Fall back to AppMagic publisher/icon if iTunes somehow lacked them.
    if (!base.publisher && appmagic.publisher) base.publisher = appmagic.publisher;
    if (!base.icon && appmagic.icon) base.icon = appmagic.icon;
  }
  return base;
}

// Link lookup: fetch the exact app from the linked store by id, then
// cross-search the OTHER store by the resolved name so both columns fill.
async function lookupByUrl(parsed) {
  if (parsed.store === 'appStore') {
    // iTunes (base details) + AppMagic (screenshots/details) in parallel.
    const [itunes, appmagic] = await Promise.all([
      safe(() => lookupAppStoreById(parsed.id, parsed.country)),
      safe(() => lookupAppMagicAppStore(parsed.id, parsed.country))
    ]);
    const appStore = mergeAppStore(itunes, appmagic);
    const playStore = appStore.found
      ? await safe(() => searchPlayStore(appStore.name))
      : { found: false };
    return { appStore, playStore };
  }
  const playStore = await safe(() => lookupPlayStoreById(parsed.id, parsed.country));
  const appStore = playStore.found
    ? await safe(() => searchAppStore(playStore.name))
    : { found: false };
  return { appStore, playStore };
}

// Accepts either a game name/keyword OR an App Store / Play Store link.
async function resolveQuery(query) {
  const parsed = parseStoreUrl(query);
  if (parsed) {
    const stores = await lookupByUrl(parsed);
    return { query, inputType: 'url', source: parsed.store, ...stores };
  }
  const stores = await lookupByName(query);
  return { query, inputType: 'name', ...stores };
}

// Back-compat helper for the icon endpoints (always name-based callers).
async function lookupGame(query) {
  return lookupByName(query);
}

// Unified search — handles a keyword/name or a pasted store link via ?q=.
app.get('/api/lookup', async (req, res, next) => {
  try {
    const query = (req.query.q || '').toString().trim();
    if (!query) return res.status(400).json({ error: 'Query (q) is required' });
    const result = await resolveQuery(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/game/:name', async (req, res, next) => {
  try {
    const query = (req.params.name || '').trim();
    if (!query) return res.status(400).json({ error: 'Game name is required' });
    const result = await resolveQuery(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

function pickIcon(stores, preferred) {
  const order =
    preferred === 'playStore'
      ? ['playStore', 'appStore']
      : preferred === 'appStore'
      ? ['appStore', 'playStore']
      : ['appStore', 'playStore'];

  for (const key of order) {
    const s = stores[key];
    if (s && s.found && s.icon) {
      return { icon: s.icon, store: key, name: s.name };
    }
  }
  return null;
}

app.get('/api/game/:name/icon', async (req, res, next) => {
  try {
    const query = (req.params.name || '').trim();
    if (!query) return res.status(400).json({ error: 'Game name is required' });

    const stores = await lookupGame(query);
    const picked = pickIcon(stores, req.query.store);

    if (!picked) {
      return res
        .status(404)
        .json({ found: false, query, error: 'Game not found on either store' });
    }

    res.json({ found: true, query, ...picked });
  } catch (err) {
    next(err);
  }
});

app.get('/api/game/:name/icon.png', async (req, res, next) => {
  try {
    const query = (req.params.name || '').trim();
    if (!query) return res.status(400).send('Game name is required');

    const stores = await lookupGame(query);
    const picked = pickIcon(stores, req.query.store);

    if (!picked) return res.status(404).send('Game not found');

    const upstream = await fetch(picked.icon);
    if (!upstream.ok) {
      return res.status(502).send(`Upstream icon fetch failed: ${upstream.status}`);
    }

    res.setHeader(
      'Content-Type',
      upstream.headers.get('content-type') || 'image/png'
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Game-Name', encodeURIComponent(picked.name || query));
    res.setHeader('X-Game-Store', picked.store);

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Game search server listening on http://localhost:${PORT}`);
});
