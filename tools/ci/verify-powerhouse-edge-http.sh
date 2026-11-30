#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
curl --fail --silent --show-error --location --max-time 60 \
  'https://registry.npmjs.org/@deno/linux-x64-glibc/-/linux-x64-glibc-2.5.6.tgz' -o "$work/deno.tgz"
node --input-type=module - "$work/deno.tgz" <<'NODE'
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const actual='sha512-'+createHash('sha512').update(readFileSync(process.argv[2])).digest('base64');
if(actual!=='sha512-aYct9Vp1RgKR2yW9hyWGTIL0EN0MgqaBuD0fbnQHygd4ftSfd/aWcBB3+n7OTUX/YNWSxYkOMLV1N8RWUCj4jw==') throw Error('DENO_RUNTIME_INTEGRITY_MISMATCH');
NODE
tar -xOzf "$work/deno.tgz" package/deno > "$work/deno"
chmod 700 "$work/deno"
"$work/deno" check --no-config --no-remote supabase/functions/powerhouse-runtime/index.ts
"$work/deno" test --no-config --allow-net=127.0.0.1 --allow-env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY tests/brain-runtime-edge-http-replay.test.ts
