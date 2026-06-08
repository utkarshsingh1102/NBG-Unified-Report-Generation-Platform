#!/usr/bin/env bash
# Stop everything the suite uses by freeing its ports.
set -uo pipefail
PORTS=(3000 3001 5173 8000 8080)
echo "▸ Stopping NBG suite — freeing ports: ${PORTS[*]}"
for p in "${PORTS[@]}"; do
  lsof -ti:"$p" 2>/dev/null | xargs kill -9 2>/dev/null || true
done
echo "✓ Done."
