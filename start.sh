#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo 'PORT must be a valid TCP port.' >&2; exit 1; }

run() { /usr/bin/time -p "$@"; }
run npm install --ignore-scripts --no-audit --no-fund
run npm run build

DEPLOYMENT_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
run mkdir -p "$DEPLOYMENT_DIR"
run node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=process.argv[1]; const output=path.join(project,"dist"); fs.writeFileSync(process.argv[2], JSON.stringify({project,directory:output}, null, 2)+"\n")' "$PROJECT_DIR" "$DEPLOYMENT_DIR/deployment-output.json"

# Keep the static server attached to this process so the controller can supervise it.
run python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
