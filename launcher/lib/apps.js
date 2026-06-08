// Single source of truth for the suite. Consumed by:
//   - server.js          (proxy routing table + WS upgrade dispatch)
//   - app/api/status      (health pings)
//   - app/page + cards    (rendered links + status dots)
//
// Targets are read from env so the same config works locally (localhost) and
// under docker-compose (service names). Written as CommonJS so the plain-Node
// custom server (server.js) and the Next App Router can both import it.

const env = (k, d) => process.env[k] || d;

const APPS = [
  {
    key: "promising",
    name: "Report Generation",
    description:
      "Generate multi-slide Promising / Failure / Market report decks (PNG / PDF).",
    accent: "#f5c518",
    // Reverse-proxied under a sub-path on the gateway.
    mode: "proxy",
    prefix: "/promising",
    // Next serves "/promising" directly and 308s "/promising/" back to it, so
    // link WITHOUT the trailing slash (no trailingSlash flag below).
    href: "/promising",
    target: env("PROMISING_URL", "http://localhost:3000"),
    healthUrl: env("PROMISING_URL", "http://localhost:3000") + "/",
  },
  {
    key: "search",
    name: "Game Search",
    description:
      "Search the App Store + Google Play and return the best-fit game per store.",
    accent: "#34d399",
    mode: "proxy",
    prefix: "/search",
    // Trailing slash matters: Vite's base is "/search/" and 404s on "/search".
    // The flag tells the gateway to 308 a bare "/search" -> "/search/".
    href: "/search/",
    trailingSlash: true,
    target: env("SEARCH_URL", "http://localhost:5173"),
    apiTarget: env("SEARCH_API_URL", "http://localhost:3001"),
    // The Express API exposes a real health route.
    healthUrl: env("SEARCH_API_URL", "http://localhost:3001") + "/api/health",
  },
  {
    key: "market",
    name: "Market Radar",
    description:
      "Automate 1080x1080 Market Radar social posts (FastAPI / Pillow).",
    accent: "#60a5fa",
    // Deep-linked to its own port — templates left untouched (hybrid choice).
    mode: "link",
    href: env("MARKET_PUBLIC_URL", env("MARKET_URL", "http://localhost:8000")),
    target: env("MARKET_URL", "http://localhost:8000"),
    healthUrl: env("MARKET_URL", "http://localhost:8000") + "/",
  },
];

module.exports = { APPS };
