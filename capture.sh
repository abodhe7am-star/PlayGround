#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the screenshot output directory.}"
run() { /usr/bin/time -p "$@"; }
run mkdir -p "$CAPTURE_DIR"
run node "$(dirname "${BASH_SOURCE[0]}")/scripts/capture.mjs"
