#!/bin/sh
# Gate a commit in a worktree, so the main tree stays editable. See AGENTS.md,
# "Where a gate runs, and when to start one".
#
# Usage: scripts/gate.sh [ref]            # default HEAD
#        FIELDWORK_TEST_PORT=4185 scripts/gate.sh
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
tree="${FIELDWORK_GATE_TREE:-$here/../fieldwork-gate}"
port="${FIELDWORK_TEST_PORT:-4184}"
# CHROMIUM ONLY BY DEFAULT, the practitioner's decision of 2026-11-03: "it's slowing us down", and "I am testing
# on Chromium anyway not Safari". WebKit stays in CI's verify job, which runs both on every push. Name both to
# gate both: FIELDWORK_BROWSERS=chromium,webkit scripts/gate.sh
browsers="${FIELDWORK_BROWSERS:-chromium}"
# SIX BROWSER TEST FILES AT ONCE, the practitioner's choice of 2026-12-04 (docs/audits/gating-audit.md): on one build
# the Chromium suite took 15.4 minutes at 4 workers, 13.6 at 5 and 12.9 at 6, none failing. On 2026-11-19, 8 took
# longer than 4 and one test failed. A test that fails only at 6 sends it back to 4. Set FIELDWORK_WORKERS to change it.
workers="${FIELDWORK_WORKERS:-6}"
# Resolve in THIS tree: a bare "HEAD" inside the worktree would mean the worktree's own head,
# which is whatever the last gate left there.
sha=$(git -C "$here" rev-parse "${1:-HEAD}")

# Before the worktree moves, so a machine that cannot run a browser costs seconds and no run.
(cd "$here" && FIELDWORK_BROWSERS="$browsers" node scripts/gate-preflight.mjs)

if [ ! -d "$tree/.git" ] && [ ! -f "$tree/.git" ]; then
  git -C "$here" worktree add --detach "$tree" "$sha"
  # Shared rather than installed: 230 MB and several minutes saved per setup, and the gate then
  # runs against exactly the dependencies developed against, which is what a landing check is for.
  ln -s "$here/node_modules" "$tree/node_modules"
else
  git -C "$tree" checkout --detach --force "$sha"
fi

echo "Gating $(git -C "$here" log --oneline -1 "$sha") in $tree on port $port, browsers: $browsers"
# WHAT THE MACHINE WAS DOING, in the log, because a gate cannot see it and its result depends on it. On 2026-12-18
# three gates in a row went red on six different tests, each waiting for something to appear, and each passing alone;
# the machine was taken for idle. It was not: `mediaanalysisd` was at 179% of a core and Spotlight's indexer at 81%,
# with load averages of 14 to 17.5 on 14 cores. A red gate is not readable without this line.
echo "Machine at start: load averages$(uptime | sed 's/.*load averages://'), $(sysctl -n hw.ncpu) cores"
cd "$tree"
FIELDWORK_TEST_PORT="$port" FIELDWORK_BROWSERS="$browsers" FIELDWORK_WORKERS="$workers" npm run check \
  && echo "Machine at end: load averages$(uptime | sed 's/.*load averages://')" \
  || { echo "Machine at end: load averages$(uptime | sed 's/.*load averages://')"; exit 1; }
