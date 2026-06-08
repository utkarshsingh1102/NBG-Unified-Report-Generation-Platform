# NextBigGames — Report & Market-Radar Suite

A single master page that brings the three NBG apps together behind one URL.

```
Gateway  http://localhost:8080
 ├─ /            master launcher (cards + live status)
 ├─ /promising   → Promising-Report-V2   (Next.js report decks)
 ├─ /search      → game-search-service    (App Store + Play search)
 └─ Market Radar → http://localhost:8000  (opens on its own port)
```

## Run the whole suite

```bash
./start-all.sh        # boots all apps + gateway, waits until ready
# open http://localhost:8080
./stop-all.sh         # or Ctrl+C in the start-all terminal
```

Logs stream to `./logs/*.log`. First run installs each app's dependencies, so be patient.

## How it works

- **`launcher/`** — a Next.js custom server (`server.js`) that serves the master
  page and reverse-proxies `/promising` and `/search` to the underlying apps
  (HTTP + WebSocket HMR + streamed export downloads). Market Radar is
  **deep-linked** on its own port, so its templates stay untouched.
- **Prefix-awareness is env-gated.** Each proxied app reads an env var that
  defaults to empty/root, so running any app standalone via its own `./start.sh`
  behaves exactly as before:
  - Promising-Report-V2 → `NEXT_PUBLIC_BASE_PATH` (Next `basePath`/`assetPrefix`)
  - game-search client → `VITE_BASE` + `VITE_API_BASE`
- See `.env.example` for every variable. `start-all.sh` sets them for you.

## Run a single app standalone

Each app still works on its own — no suite env needed:

```bash
cd Promising-Report-V2 && ./start.sh        # :3000
cd game-search-service && ./start.sh        # :5173 (+ :3001 API)
cd Market-Radar-Automation && ./start.sh    # :8000
```

## Docker (optional)

`docker-compose.yml` is a best-effort dev-mode mirror of `start-all.sh`. The
verified path is `./start-all.sh` on the host.
