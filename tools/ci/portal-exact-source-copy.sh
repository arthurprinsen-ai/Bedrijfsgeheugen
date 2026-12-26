#!/usr/bin/env bash
# Serves the portal source of the exact published commit on loopback for the long page sweep.
# It never contacts protected routes, changes provider security or replaces the live readback.
set -euo pipefail

sha="${PORTAL_EXPECTED_SHA:-}"
live="${PORTAL_ALIAS_URL:-https://www.bedrijfsgeheugen.nl}"
port="${PORTAL_COPY_PORT:-4174}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "::error::PORTAL_COPY_SHA_INVALID"; exit 1; }

dir="$(mktemp -d)/source"
git worktree add --quiet --detach "$dir" "$sha"
[ "$(git -C "$dir" rev-parse HEAD)" = "$sha" ] || { echo "::error::PORTAL_COPY_SHA_MISMATCH"; exit 1; }
# The production build stamps the module addresses; the same step makes the copy comparable.
(cd "$dir" && node scripts/brain/portal-explanation-inventory.mjs --write --stamp-assets >/dev/null)

# Proof that the copy is what visitors get: these files must match production byte for byte.
for file in app.js page-shell.js parity-manifest.js router.js navigation.css rituals-belevenis.css; do
  published="$(mktemp)"
  curl --fail --silent --show-error --max-time 30 -H 'Cache-Control: no-cache' "${live}/portal-v2/${file}?copy_proof=${sha}" -o "$published"
  cmp --silent "$published" "$dir/portal-v2/$file" || { echo "::error::PORTAL_COPY_DIFFERS_FROM_PRODUCTION:${file}"; exit 1; }
done

[ ! -e "$dir/portaal/demo" ] || { echo "::error::PORTAL_COPY_DEMO_ROUTE_OCCUPIED"; exit 1; }
mkdir -p "$dir/portaal"
ln -s ../portal-v2 "$dir/portaal/demo"
(cd "$dir" && exec nohup python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1) &
for attempt in $(seq 1 30); do
  if curl -fsS --max-time 5 "http://127.0.0.1:${port}/portal-v2/" -o /dev/null 2>/dev/null; then
    echo "PORTAL_EXACT_COPY_READY:sha=${sha}:port=${port}"
    [ -z "${GITHUB_ENV:-}" ] || echo "PORTAL_EXACT_COPY_URL=http://127.0.0.1:${port}" >> "$GITHUB_ENV"
    exit 0
  fi
  sleep 1
done
echo "::error::PORTAL_COPY_NOT_REACHABLE"
exit 1
