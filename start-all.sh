#!/usr/bin/env bash
#
# NBG Suite — one-command orchestrator.
# Boots all three apps + the gateway with the env vars that make the two
# proxied apps prefix-aware, then waits until everything is reachable.
#
#   Gateway / master page : http://localhost:8080
#     /promising  -> Promising-Report-V2 (Next, basePath=/promising)
#     /search     -> game-search Vite client (base=/search/) + Express API
#   Market Radar          : http://localhost:8000  (deep-linked, own port)
#
# Every prefix env var defaults to empty in each app, so running an app via its
# own ./start.sh (without these) is completely unchanged.

set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
mkdir -p logs

PORTS=(3000 3001 5173 8000 8080)

free_ports() {
  for p in "${PORTS[@]}"; do
    lsof -ti:"$p" 2>/dev/null | xargs kill -9 2>/dev/null || true
  done
}

cleanup() {
  echo
  echo "▸ Stopping the suite…"
  kill $(jobs -p) 2>/dev/null || true
  free_ports
  exit 0
}
trap cleanup INT TERM

echo "▸ Freeing ports: ${PORTS[*]}"
free_ports

# Launcher deps (first run only).
if [ ! -d launcher/node_modules ]; then
  echo "▸ Installing launcher dependencies (first run)…"
  ( cd launcher && npm install ) || { echo "launcher npm install failed"; exit 1; }
fi

echo "▸ Starting Promising-Report-V2   → :3000  (/promising)"
(
  cd "$ROOT/Promising-Report-V2" &&
  NEXT_PUBLIC_BASE_PATH=/promising ./start.sh
) >logs/promising.log 2>&1 &

echo "▸ Starting game-search-service   → :5173 client / :3001 api  (/search)"
(
  cd "$ROOT/game-search-service" &&
  VITE_BASE=/search/ \
  VITE_API_BASE=/search/api \
  VITE_HMR_CLIENT_PORT=8080 \
  CLIENT_ORIGIN=http://localhost:5173,http://localhost:8080 \
  ./start.sh
) >logs/search.log 2>&1 &

echo "▸ Starting Market-Radar-Automation → :8000  (own port, untouched)"
(
  cd "$ROOT/Market-Radar-Automation" &&
  ./start.sh
) >logs/market.log 2>&1 &

echo "▸ Starting gateway               → :8080"
(
  cd "$ROOT/launcher" &&
  PORT=8080 npm run dev
) >logs/gateway.log 2>&1 &

wait_up() { # name url
  local name="$1" url="$2"
  for _ in $(seq 1 90); do
    if curl -sf -o /dev/null --max-time 2 "$url"; then
      echo "   ✓ $name"
      return 0
    fi
    sleep 2
  done
  echo "   ⚠ $name not ready yet — check logs/${name}.log"
  return 1
}

echo "▸ Waiting for services to come up (first run installs deps — be patient)…"
wait_up "gateway"   "http://localhost:8080/api/status" || true
wait_up "promising" "http://localhost:3000/promising"  || true
wait_up "search"    "http://localhost:3001/api/health" || true
wait_up "market"    "http://localhost:8000/"           || true

cat <<'EOF'

  ────────────────────────────────────────────────────────────
   NBG Suite is up.   Open  →   http://localhost:8080
  ────────────────────────────────────────────────────────────
   • Launcher / master page    http://localhost:8080
   • Promising Report          http://localhost:8080/promising
   • Game Search               http://localhost:8080/search
   • Market Radar              http://localhost:8000   (own port)

   Logs: ./logs/*.log      Stop: Ctrl+C   (or ./stop-all.sh)
  ────────────────────────────────────────────────────────────
EOF

# Keep the orchestrator in the foreground so Ctrl+C tears everything down.
wait
