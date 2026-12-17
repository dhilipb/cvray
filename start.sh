#!/usr/bin/env bash
# Stop any server on the port, then run CVRay (Next.js + terminal bridge) in the foreground.
set -euo pipefail
cd "$(dirname "$0")"

PORT="${PORT:-3344}"

pids="$(lsof -ti "tcp:$PORT" -sTCP:LISTEN || true)"
if [ -n "$pids" ]; then
  echo "stopping server on :$PORT ($pids)"
  kill $pids
  sleep 1
fi

# shortcut: dev mode with live reload; set NODE_ENV=production after `pnpm build` for prod
export PORT
exec node server.mjs
