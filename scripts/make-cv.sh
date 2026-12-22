#!/usr/bin/env bash
# Print the home page to assets/Naphat_Nithisopa_CV.pdf with Chrome.
# Start the preview first (./scripts/serve.sh), then run this in a second terminal: ./scripts/make-cv.sh
set -euo pipefail
cd "$(dirname "$0")/.."

chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
page="${1:-http://localhost:4000/}"

"$chrome" --headless --log-level=3 --no-pdf-header-footer --print-to-pdf="assets/Naphat_Nithisopa_CV.pdf" "$page"
