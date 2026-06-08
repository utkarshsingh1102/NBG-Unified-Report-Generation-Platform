#!/usr/bin/env bash
# start.sh — boot the Game Store Lookup app (server :3001 + client :5173).
# Run from anywhere: ./start.sh

set -euo pipefail

# Resolve the project root (directory this script lives in) so the script
# works no matter where it's invoked from.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

SERVER_PORT=3001
CLIENT_PORT=5173

log() { printf "\033[1;36m[start]\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m[start]\033[0m %s\n" "$*"; }
err() { printf "\033[1;31m[start]\033[0m %s\n" "$*" >&2; }

# 1. Sanity-check toolchain.
command -v node >/dev/null 2>&1 || { err "node is not installed. Install Node 18+."; exit 1; }
command -v npm  >/dev/null 2>&1 || { err "npm is not installed."; exit 1; }

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then
  err "Node 18+ required (found v$(node -v)). The server uses native fetch."
  exit 1
fi

# 2. Free the ports if something is squatting on them.
free_port() {
  local port="$1"
  local pids
  pids="$(lsof -ti:"$port" 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    warn "port $port is in use by PID(s): $pids — killing"
    echo "$pids" | xargs kill -9 2>/dev/null || true
    sleep 1
  fi
}
free_port "$SERVER_PORT"
free_port "$CLIENT_PORT"

# 3. Install deps if any node_modules dir is missing.
need_install=0
[ -d node_modules ] || need_install=1
[ -d server/node_modules ] || need_install=1
[ -d client/node_modules ] || need_install=1
if [ "$need_install" -eq 1 ]; then
  log "installing dependencies (one-time)…"
  npm run install:all
fi

# 4. Start.
log "starting dev servers — server on :$SERVER_PORT, client on :$CLIENT_PORT"
log "open http://localhost:$CLIENT_PORT in your browser"
log "Ctrl+C to stop"
exec npm run dev
