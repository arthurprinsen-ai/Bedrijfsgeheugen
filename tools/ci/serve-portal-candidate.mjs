#!/usr/bin/env node
// Serves the checked-out portal on loopback, so every portal browser spec can run before a merge.
// Same routes as production for the portal pages; API calls answer 404 and never reach a provider.
// Usage: node tools/ci/serve-portal-candidate.mjs [port]
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

export function resolveRequest(pathname, root) {
  let path = decodeURIComponent(pathname);
  if (path === '/klantportaal' || /^\/portaal\/[^/]+\/?$/.test(path)) path = '/portal-v2/';
  if (path.endsWith('/')) path += 'index.html';
  const file = join(root, normalize(path));
  if (!file.startsWith(`${root}/`) || file.startsWith(`${root}/.git`) || !existsSync(file) || statSync(file).isDirectory()) return null;
  return file;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve('.'), port = Number(process.argv[2]) || 4175;
  createServer((request, response) => {
    let file = null;
    try { file = resolveRequest(new URL(request.url, 'http://localhost').pathname, root); } catch { /* malformed address */ }
    if (!file) { response.writeHead(404, { 'content-type': 'application/json' }); return response.end('{"error":"NOT_FOUND"}'); }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  }).listen(port, '127.0.0.1', () => console.log(`PORTAL_CANDIDATE_READY:http://localhost:${port}`));
}
