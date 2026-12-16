// Read a built site directory the way Netlify serves it: static files, pretty
// URLs, netlify.toml redirects and the _redirects file.
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function parseRedirects(toml = '', plain = '') {
  const rules = [];
  for (const block of toml.split(/^\[\[redirects\]\]\s*$/m).slice(1)) {
    const body = block.split(/^\[/m)[0];
    const read = key => body.match(new RegExp(`^\\s*${key}\\s*=\\s*"?([^"\\n]*)"?`, 'm'))?.[1]?.trim();
    const from = read('from');
    if (from) rules.push({ from, to: read('to') || '', status: Number(read('status') || 301), force: read('force') === 'true', conditional: /^\s*(conditions|\[redirects\.(conditions|query)\])|^\s*query\s*=/m.test(block) });
  }
  const lines = [];
  for (const line of plain.split('\n')) {
    const [from, ...tokens] = line.trim().split(/\s+/);
    if (!from?.startsWith('/')) continue;
    // Netlify syntax: from [query=value ...] to [status[!]] [conditions].
    const at = tokens.findIndex(t => /^(\/|https?:)/.test(t));
    if (at < 0) continue;
    const status = /^\d{3}!?$/.test(tokens[at + 1] || '') ? tokens[at + 1] : '301';
    const query = tokens.slice(0, at).map(t => t.split('='));
    lines.push({ from, to: tokens[at], query, status: Number.parseInt(status, 10), force: status.endsWith('!'), conditional: tokens.slice(at + 2).length > 0 });
  }
  // Netlify processes _redirects before netlify.toml.
  return [...lines, ...rules];
}

function match(rule, path, params) {
  if (/^https?:/.test(rule.from)) return null;
  const names = [];
  const values = [];
  for (const [key, value = ''] of rule.query || []) {
    if (!params.has(key)) return null;
    if (value.startsWith(':')) { names.push(value.slice(1)); values.push(params.get(key)); }
    else if (params.get(key) !== value) return null;
  }
  const queryNames = names.length;
  const pattern = rule.from.replace(/\/$/, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([A-Za-z]\w*)/g, (_, name) => { names.push(name); return '([^/]+)'; })
    .replace(/\*/g, () => { names.push('splat'); return '(.*)'; });
  const found = path.match(new RegExp(`^${pattern}/?$`));
  if (!found) return null;
  const captured = [...values, ...found.slice(1)];
  return names.slice(0, queryNames + found.length - 1).reduce((to, name, i) => to.replace(`:${name}`, captured[i]), rule.to);
}

export function createResolver(root, origin) {
  const read = file => existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
  const redirects = parseRedirects(read('netlify.toml'), read('_redirects')).filter(r => !r.conditional);
  const isFile = path => existsSync(join(root, path)) && statSync(join(root, path)).isFile();

  /** The file Netlify would serve for a path, without redirect rules. */
  const staticFile = path => {
    if (path.endsWith('/')) return isFile(`${path}index.html`) ? { file: `${path}index.html` } : isFile(`${path.slice(0, -1)}.html`) ? { file: `${path.slice(0, -1)}.html` } : null;
    if (isFile(path)) return { file: path };
    if (isFile(`${path}.html`)) return { file: `${path}.html` };
    if (isFile(`${path}/index.html`)) return { file: `${path}/index.html`, slash: true };
    return null;
  };

  const step = (path, params) => {
    const found = staticFile(path);
    for (const rule of redirects) {
      if (found && !rule.force) continue;
      const to = match(rule, path, params);
      if (to === null) continue;
      if (rule.status === 200) {
        if (/^https?:|^\/\.netlify\//.test(to)) return { status: 200 };
        const target = staticFile(to.split('?')[0]);
        return target ? { status: 200, file: target.file } : { status: 404 };
      }
      if (rule.status >= 400) return { status: rule.status };
      return { status: rule.status, location: to };
    }
    if (!found) return { status: 404 };
    if (found.slash) return { status: 301, location: `${path}/` };
    return { status: 200, file: found.file };
  };

  return function resolve(url) {
    const start = new URL(url);
    let current = start; let first = ''; let firstStatus = 0; let result;
    for (let hop = 0; hop < 6; hop++) {
      let path; try { path = decodeURIComponent(current.pathname); } catch { path = current.pathname; }
      result = step(path, current.searchParams);
      if (!result.location) break;
      const next = new URL(result.location, origin);
      if (!next.search) next.search = current.search;
      current = next;
      first ||= current.href;
      firstStatus ||= result.status;
      if (current.origin !== origin) return { status: result.status, location: first, redirect: firstStatus || result.status, final: current.href };
    }
    return { status: result.status, location: first, redirect: firstStatus, final: current.href, file: result.file };
  };
}
