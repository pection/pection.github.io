#!/usr/bin/env bash
# Preview the site at http://localhost:4000 with the same Jekyll version GitHub Pages uses.
# Needs Docker. The first run downloads gems (a few minutes); later runs reuse them.
set -euo pipefail
cd "$(dirname "$0")/.."

docker run --rm -it \
  -p 4000:4000 \
  -v "$PWD":/site \
  -v pection-site-gems:/usr/local/bundle \
  -w /site \
  ruby:3.3 \
  bash -c "bundle install --quiet && bundle exec jekyll serve --host 0.0.0.0 --livereload --force_polling"
