#!/usr/bin/env bash
# Start a new day of the Kickstart project, with the next number and today's date:
#   ./scripts/new-day.sh "Limits on calls and time"
set -euo pipefail
cd "$(dirname "$0")/../_days"

if [ $# -ne 1 ]; then
  echo 'Give the day a title, for example: ./scripts/new-day.sh "Limits on calls and time"' >&2
  exit 1
fi
last=$(ls | grep -E '^[0-9]+' | sort -n | tail -1)
number=$((10#${last%%[!0-9]*} + 1))
file=$(printf '%03d.md' "$number")

cat > "$file" <<EOF
---
date: $(date +%F)
title: '$(sed "s/'/''/g" <<<"$1")'
done:
  - harness: What got done, one line for each thing. # harness, radar, monitor or camp
  - A line without a project.

# Everything below is optional. Take away the "#" to use it.
# steps: { harness: [3] } # finished today: the third step of the harness in _data/kickstart.yml
# measured:
#   value: 12 ms
#   label: what the number means.
# broke: What went wrong, and the fix.
# tomorrow: What comes next.
---
EOF
echo "Day $number is in _days/$file"
