// Read-only parity report: Supabase provider Edge Functions vs Git source vs
// supabase/config.toml declarations. The Supabase GitHub integration only
// deploys functions declared in config.toml, so a merged change to an
// undeclared function never reaches production without any red check.
// Pure compare function plus a small CLI. It changes and deploys nothing.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {declaredFunctions} from '../supabase/edge-runtime-scope.mjs';

export function gitFunctionDirs(dir = 'supabase/functions') {
  return readdirSync(dir)
    .filter(n => !n.startsWith('_') && statSync(`${dir}/${n}`).isDirectory())
    .sort();
}

function slugs(rows, label) {
  if (!Array.isArray(rows)) throw new Error('EDGE_PARITY_INPUT_INVALID:' + label);
  const m = new Map();
  for (const r of rows) {
    const s = String(r?.slug || '');
    if (!s) throw new Error('EDGE_PARITY_INPUT_INVALID:' + label);
    if (m.has(s)) throw new Error('EDGE_PARITY_DUPLICATE_SLUG:' + label + ':' + s);
    m.set(s, r);
  }
  return m;
}

// changedAfterDeploy (optional): slugs whose Git source changed after the
// provider's last update. Only pass it from a full (non-shallow) history;
// a shallow clone dates every file to the clone boundary and is not proof.
export function compareEdgeFunctionParity({provider, gitDirs, declared, changedAfterDeploy = []}) {
  const p = slugs(provider, 'provider');
  if (p.size === 0) throw new Error('EDGE_PARITY_PROVIDER_EMPTY_NOT_PROOF');
  if (!Array.isArray(gitDirs) || !Array.isArray(declared)) throw new Error('EDGE_PARITY_INPUT_INVALID:git');
  const g = new Set(gitDirs), d = new Set(declared), stale = new Set(changedAfterDeploy);
  const findings = [];
  const add = (code, slug, detail, owner) => findings.push({code, slug, detail, owner});
  for (const s of g) {
    if (!d.has(s)) {
      add(stale.has(s) ? 'UNDECLARED_SOURCE_CHANGED_AFTER_DEPLOY' : 'UNDECLARED_NEVER_AUTO_DEPLOYED', s,
        stale.has(s) ? 'merged source is newer than the provider version and cannot deploy' : 'not in supabase/config.toml, so the GitHub integration never deploys it',
        'function owner: review provider/Git drift, then declare it in supabase/config.toml with the provider verify_jwt value');
    }
    if (!p.has(s)) add('SOURCE_NOT_IN_PROVIDER', s, 'Git directory without a provider function', 'function owner: declare and deploy through protected main');
  }
  for (const s of d) {
    if (!g.has(s)) add('DECLARED_WITHOUT_SOURCE', s, 'declared in config.toml but no directory', 'function owner: remove the stale declaration or restore the source');
    if (!p.has(s)) add('DECLARED_NOT_IN_PROVIDER', s, 'declared but not deployed', 'delivery owner: protected main deploy and provider readback');
  }
  for (const [s, row] of p) {
    if (!g.has(s)) {
      add('PROVIDER_ONLY_NO_SOURCE', s,
        row.verify_jwt === false ? 'production function without Git source, verify_jwt=false' : 'production function without Git source, verify_jwt=true',
        'security owner: identify, then land the source or retire it; never delete without owner proof');
    }
  }
  findings.sort((a, b) => a.code.localeCompare(b.code) || a.slug.localeCompare(b.slug));
  const count = code => findings.filter(f => f.code === code).length;
  return {
    ok: findings.length === 0,
    counts: {provider: p.size, git: g.size, declared: d.size},
    summary: {
      undeclared: count('UNDECLARED_NEVER_AUTO_DEPLOYED') + count('UNDECLARED_SOURCE_CHANGED_AFTER_DEPLOY'),
      undeclaredChangedAfterDeploy: count('UNDECLARED_SOURCE_CHANGED_AFTER_DEPLOY'),
      providerOnly: count('PROVIDER_ONLY_NO_SOURCE'),
      providerOnlyPublic: findings.filter(f => f.code === 'PROVIDER_ONLY_NO_SOURCE' && p.get(f.slug).verify_jwt === false).length,
    },
    findings,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('usage: edge-function-parity-report.mjs <provider-functions.json> [changed-after-deploy.txt]'); process.exit(2); }
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const changed = process.argv[3] ? readFileSync(process.argv[3], 'utf8').split(/\r?\n/).filter(Boolean) : [];
  const report = compareEdgeFunctionParity({
    provider: Array.isArray(raw) ? raw : raw.functions,
    gitDirs: gitFunctionDirs(),
    declared: declaredFunctions(readFileSync('supabase/config.toml', 'utf8')),
    changedAfterDeploy: changed,
  });
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
