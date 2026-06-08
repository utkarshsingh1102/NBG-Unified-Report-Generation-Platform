# Game Store Lookup

Full-stack application that searches for a game by name on **both the Apple App Store and Google Play Store** in parallel and shows side-by-side results.

## Overview

- **Frontend**: React + Vite SPA with a search bar and two result columns.
- **Backend**: Node.js + Express service that fans out to the iTunes Search API and `google-play-scraper` simultaneously, normalizes the responses, and returns a single payload.

## Project structure

```
game-search-service/
├── client/          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/          # Node.js + Express backend
│   ├── services/
│   │   ├── appStore.js
│   │   └── playStore.js
│   ├── index.js
│   └── package.json
└── package.json     # Root: runs both via concurrently
```

## Install

From the repo root:

```bash
npm run install:all
```

This installs root dependencies plus both `server` and `client`.

## Run

```bash
npm run dev
```

This starts:

- API server at **http://localhost:3001**
- Vite dev server at **http://localhost:5173**

The Vite dev server proxies `/api/*` to the backend, so the browser sees a single origin.

## Architecture

```
 ┌─────────────────────┐         ┌──────────────────────┐
 │  React (Vite)       │  /api   │  Express server      │
 │  localhost:5173     │ ──────▶ │  localhost:3001      │
 │  - SearchBar        │  proxy  │                      │
 │  - StoreColumn ×2   │         │  GET /api/game/:name │
 └─────────────────────┘         └──────────┬───────────┘
                                            │
                          Promise.allSettled │
                          ┌─────────────────┴─────────────────┐
                          ▼                                   ▼
                ┌──────────────────┐               ┌──────────────────────┐
                │ iTunes Search API│               │ google-play-scraper  │
                │ itunes.apple.com │               │ (scrapes play.google)│
                └──────────────────┘               └──────────────────────┘
```

## API

### `GET /api/health`
Returns `{ "status": "ok" }`.

### `GET /api/game/:name/icon.png`
**The "give me the icon" endpoint** — built for other applications to embed directly. Searches both stores, returns the icon image **bytes** with `Content-Type: image/jpeg|png`. Drop the URL into an `<img src>` and you're done.

- Optional `?store=appStore|playStore` to prefer one source (default: App Store first, fall back to Play Store).
- Returns **404** if the game is not found on either store.
- Sets `Cache-Control: public, max-age=86400` and exposes `X-Game-Name` / `X-Game-Store` response headers.

```html
<img src="http://your-host:3001/api/game/Clash%20of%20Clans/icon.png" />
```

```js
// fetch as a Blob
const res = await fetch('http://your-host:3001/api/game/Subway%20Surfers/icon.png');
const blob = await res.blob();
```

### `GET /api/game/:name/icon`
Same lookup, but returns the icon **URL as JSON** instead of binary — useful when the caller wants to fetch the asset directly from Apple's / Google's CDN.

```json
{
  "found": true,
  "query": "Clash of Clans",
  "icon": "https://is1-ssl.mzstatic.com/.../512x512bb.jpg",
  "store": "appStore",
  "name": "Clash of Clans"
}
```

Returns `404` with `{ "found": false, ... }` when the game is missing.

### `GET /api/game/:name`
Searches both stores in parallel and returns:

```json
{
  "query": "Clash of Clans",
  "appStore": {
    "found": true,
    "name": "Clash of Clans",
    "publisher": "Supercell",
    "icon": "https://…",
    "screenshots": ["https://…", "https://…"],
    "rating": 4.6,
    "ratingCount": 1234567,
    "genre": "Strategy",
    "storeUrl": "https://apps.apple.com/…"
  },
  "playStore": {
    "found": true,
    "name": "Clash of Clans",
    "publisher": "Supercell",
    "icon": "https://…",
    "screenshots": ["https://…", "https://…"],
    "rating": 4.5,
    "ratingCount": 60000000,
    "genre": "Strategy",
    "storeUrl": "https://play.google.com/store/apps/details?id=com.supercell.clashofclans"
  }
}
```

Either store may instead return `{ "found": false }` when there is no match or the upstream call fails.

## Try it

Search for:

- Clash of Clans
- Subway Surfers
- Monument Valley

## Calling this service from another application

1. **Make it reachable.** Locally it runs on `http://localhost:3001`. To consume it from another machine / container / cloud app, deploy this service somewhere (any Node host: Render, Railway, Fly.io, EC2, a Docker container) and use that public URL.
2. **Open CORS for the consumer.** The allowed origin is controlled by the `CLIENT_ORIGIN` env var on the server:
   - single origin: `CLIENT_ORIGIN=https://my-other-app.com`
   - multiple: `CLIENT_ORIGIN=http://localhost:5173,https://my-other-app.com`
   - allow any: `CLIENT_ORIGIN=*`
3. **Call from the consumer:**

   ```js
   // browser or any JS runtime — get just the icon URL
   const r = await fetch(`https://games-api.example.com/api/game/${encodeURIComponent(name)}/icon`);
   const { found, icon } = await r.json();

   // or embed the binary directly
   <img src={`https://games-api.example.com/api/game/${encodeURIComponent(name)}/icon.png`} />
   ```

   ```bash
   # cURL — save the icon to disk
   curl -o icon.jpg "https://games-api.example.com/api/game/Clash%20of%20Clans/icon.png"
   ```

> **Note:** server-to-server callers (backend ↔ backend) are not subject to CORS and can call the API freely regardless of the `CLIENT_ORIGIN` setting. CORS only matters for browser-based callers.

## Known limitations

- `google-play-scraper` scrapes Play Store HTML and is **rate-limited** by Google. Frequent searches may temporarily fail; the API will return `{ "found": false }` for the Play Store column rather than crash.
- The iTunes Search API is country-scoped and defaults to the US storefront.
- Genre filtering uses keyword heuristics and may occasionally exclude obscure games.
- No caching layer — every request hits both upstreams. Add Redis / in-memory caching for production use.

## Tech

- React 18, Vite 5
- Express 4
- google-play-scraper 10
- Axios (client), native `fetch` (server, Node 18+)
