// Custom Next.js server that doubles as the suite gateway.
//
//   :8080 /            -> launcher master page (Next handler)
//         /api/status  -> launcher health route
//         /promising/* -> proxy -> Promising-Report-V2 (Next, basePath=/promising)
//         /search/api/* -> proxy -> game-search Express API (:3001, prefix stripped)
//         /search/*     -> proxy -> game-search Vite client (:5173, base=/search/)
//
// UI proxies forward the sub-path UNCHANGED because each app owns its prefix
// natively (Next basePath / Vite base). Only the Express API — which is not
// prefix-aware — gets "/search" stripped before forwarding.

const http = require("http");
const fs = require("fs");
const path = require("path");
const next = require("next");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { APPS } = require("./lib/apps.js");

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "8080", 10);

const app = next({ dev });
const handle = app.getRequestHandler();

const page502 = fs.readFileSync(
  path.join(__dirname, "public", "502.html"),
  "utf8"
);

// http-proxy-middleware v3 calls the error handler as (err, req, res, target).
function onError(err, req, res) {
  // HTTP response object -> render the friendly 502 page.
  if (res && typeof res.writeHead === "function") {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "text/html" });
      res.end(page502);
    }
    return;
  }
  // WebSocket upgrade -> res is a raw socket.
  if (res && typeof res.destroy === "function") res.destroy();
}

function buildRoutes() {
  const routes = [];
  for (const a of APPS) {
    if (a.mode !== "proxy") continue;

    // game-search API: strip the prefix so the unmodified Express server
    // (which serves /api/...) receives the path it expects.
    if (a.apiTarget) {
      const apiPrefix = `${a.prefix}/api`;
      routes.push({
        ws: false,
        match: (u) => u === apiPrefix || u.startsWith(`${apiPrefix}/`),
        mw: createProxyMiddleware({
          target: a.apiTarget,
          changeOrigin: true,
          xfwd: true,
          pathRewrite: { [`^${a.prefix}`]: "" },
          on: {
            error: onError,
            proxyReq: (proxyReq) => {
              try {
                proxyReq.setHeader("X-Forwarded-Prefix", a.prefix);
              } catch {}
            },
          },
        }),
      });
    }

    // UI proxy: forward the sub-path as-is (app owns its prefix natively).
    routes.push({
      ws: true,
      prefix: a.prefix,
      // Only Vite-style apps need a bare "/prefix" -> "/prefix/" redirect; Next
      // does the opposite, so flagging both would create a redirect loop.
      trailingSlash: !!a.trailingSlash,
      match: (u) => u === a.prefix || u.startsWith(`${a.prefix}/`),
      mw: createProxyMiddleware({
        target: a.target,
        changeOrigin: true,
        xfwd: true,
        ws: true,
        proxyTimeout: 600000, // long Playwright export downloads stream through
        timeout: 600000,
        on: {
          error: onError,
          proxyReq: (proxyReq) => {
            try {
              proxyReq.setHeader("X-Forwarded-Prefix", a.prefix);
            } catch {}
          },
        },
      }),
    });
  }
  return routes;
}

app.prepare().then(() => {
  const upgradeHandle = app.getUpgradeHandler(); // launcher's own dev HMR (post-prepare)
  const routes = buildRoutes();

  const server = http.createServer((req, res) => {
    const url = req.url || "/";
    const pathOnly = url.split("?")[0];

    // Bare prefix with no trailing slash -> redirect to "/prefix/", but ONLY for
    // apps that need it (Vite). Next 308s the other way, so a blanket redirect
    // would loop.
    for (const r of routes) {
      if (r.trailingSlash && pathOnly === r.prefix) {
        const qs = url.slice(pathOnly.length);
        res.writeHead(308, { Location: `${r.prefix}/${qs}` });
        return res.end();
      }
    }

    for (const r of routes) {
      if (r.match(url)) {
        return r.mw(req, res, () => handle(req, res));
      }
    }
    return handle(req, res);
  });

  server.on("upgrade", (req, socket, head) => {
    const url = req.url || "/";

    // 1) Direct sub-path match (Next dev HMR: /promising/_next/webpack-hmr).
    for (const r of routes) {
      if (r.ws && r.match(url)) return r.mw.upgrade(req, socket, head);
    }

    // 2) Launcher's own Next HMR connects at the root /_next/* path.
    if (url.startsWith("/_next") || url.startsWith("/__nextjs")) {
      return upgradeHandle(req, socket, head);
    }

    // 3) Referer/Origin fallback: Vite's HMR socket opens at the root origin
    //    with no sub-path, so route it by where the page was loaded from.
    const ref = String(req.headers.referer || req.headers.origin || "");
    for (const r of routes) {
      if (r.ws && r.prefix && ref.includes(r.prefix)) {
        return r.mw.upgrade(req, socket, head);
      }
    }

    // 4) Anything else falls through to the launcher.
    return upgradeHandle(req, socket, head);
  });

  server.on("error", (err) => {
    console.error("[gateway] server error:", err);
  });

  server.listen(port, () => {
    console.log(`\n  ▸ NBG suite gateway ready on http://localhost:${port}\n`);
    for (const a of APPS) {
      const where = a.mode === "proxy" ? `${a.href}` : `${a.href} (own port)`;
      console.log(`    • ${a.name.padEnd(18)} ${where}`);
    }
    console.log("");
  });
});
