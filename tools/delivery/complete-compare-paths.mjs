import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const fail = code => { throw new Error(code); };
const path = value => typeof value === 'string' && value.length > 0 &&
  !/[\x00-\x1f\x7f]/.test(value) && !value.startsWith('/') &&
  value.split('/').every(part => part && part !== '.' && part !== '..');

// A provider response at its 300-file cap cannot establish absence of overlap.
// Require the original provider ancestry proof and use the exact immutable trees
// only when the provider list may be truncated. No branch or lease mutation.
export function completeComparePaths(diff, base, target, readTreePaths) {
  if (!sha(base) || !sha(target) || base === target || diff?.status !== 'ahead' ||
      diff.behind_by !== 0 || diff.base_commit?.sha !== base ||
      diff.merge_base_commit?.sha !== base || !Array.isArray(diff.files) ||
      diff.files.length > 300) fail('COMPARE_IDENTITY_UNPROVEN');
  const provider = new Set();
  for (const file of diff.files) {
    if (!path(file?.filename)) fail('COMPARE_PATH_INVALID');
    provider.add(file.filename);
    if (file.previous_filename != null) {
      if (!path(file.previous_filename)) fail('COMPARE_PATH_INVALID');
      provider.add(file.previous_filename);
    }
  }
  if (diff.files.length < 300) return [...provider].sort();
  const raw = readTreePaths(base, target);
  if (!Buffer.isBuffer(raw) || !raw.length || raw.at(-1) !== 0) fail('TREE_PATHS_INCOMPLETE');
  let decoded;
  try { decoded = new TextDecoder('utf-8', {fatal:true,ignoreBOM:true}).decode(raw); }
  catch { fail('TREE_PATH_ENCODING_INVALID'); }
  const paths = decoded.slice(0, -1).split('\0');
  if (!paths.every(path) || new Set(paths).size !== paths.length) fail('TREE_PATH_INVALID');
  const complete = new Set(paths);
  if (![...provider].every(p => complete.has(p))) fail('COMPARE_TREE_MISMATCH');
  return paths.sort();
}

export function exactTreePaths(base, target, cwd = process.cwd()) {
  if (!sha(base) || !sha(target)) fail('COMPARE_IDENTITY_UNPROVEN');
  const git = args => execFileSync('git', args, {cwd, timeout:30000,
    maxBuffer:16*1024*1024, stdio:['ignore','pipe','pipe']});
  const missing = [base,target].filter(id => {
    try { return git(['rev-parse','--verify',id+'^{commit}']).toString().trim() !== id; }
    catch { return true; }
  });
  if (missing.length) git(['fetch','--no-tags','--no-recurse-submodules',
    '--no-write-fetch-head','--depth=1','origin',...missing]);
  for (const id of [base,target]) {
    if (git(['rev-parse','--verify',id+'^{commit}']).toString().trim() !== id)
      fail('TREE_COMMIT_IDENTITY_UNPROVEN');
  }
  // No rename collapsing: both the original and new paths remain visible.
  return git(['diff','--name-only','-z','--no-renames','--no-ext-diff',
    '--no-textconv','--ignore-submodules=none',base,target,'--']);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [base,target] = process.argv.slice(2);
    const paths = completeComparePaths(JSON.parse(readFileSync(0,'utf8')),base,target,exactTreePaths);
    const output = paths.join('\n');
    // Existing downstream shell contract uses environment variables. Refuse
    // oversized sets rather than passing a partial list or overflowing execve.
    if (Buffer.byteLength(output) > 100000) fail('COMPARE_PATH_OUTPUT_TOO_LARGE');
    process.stdout.write(output);
  } catch (error) {
    console.error('COMPLETE_COMPARE_PATHS_UNPROVEN:', error.code || error.message);
    process.exitCode = 78;
  }
}
