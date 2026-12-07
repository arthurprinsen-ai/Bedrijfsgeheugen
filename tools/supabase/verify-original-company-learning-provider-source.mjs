import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, openSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FUNCTION = 'bg-social-metrics-sync';
const FILES = Object.freeze([
  `${FUNCTION}/index.ts`,
  '_shared/linked-company-analytics.mjs',
]);

class SourceProofError extends Error {
  constructor(code, relative) { super(code); this.code = code; this.path = relative; }
}
const fail = (code, relative) => { throw new SourceProofError(code, relative); };

function identity(value) {
  if (!value || value.slug !== FUNCTION || value.status !== 'ACTIVE'
    || !Number.isSafeInteger(value.version) || value.version < 1
    || typeof value.ezbr_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.ezbr_sha256)) {
    fail('PROVIDER_IDENTITY_INVALID');
  }
  return { version: value.version, hash: value.ezbr_sha256 };
}

function readRegularSource(root, relative, side) {
  let descriptor;
  try {
    const realRoot = realpathSync(root);
    const filename = path.resolve(realRoot, relative);
    descriptor = openSync(filename, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    // The existing Linux authority runner checks the actual opened file's full
    // canonical path, then reads that same descriptor without reopening a path.
    if (!fstatSync(descriptor).isFile() || realpathSync(`/proc/self/fd/${descriptor}`) !== filename) {
      fail(`${side}_FILE_NOT_REGULAR`, relative);
    }
    return readFileSync(descriptor);
  } catch (error) {
    if (error instanceof SourceProofError) throw error;
    if (error?.code === 'ELOOP') fail(`${side}_FILE_NOT_REGULAR`, relative);
    fail(`${side}_FILE_UNREADABLE`, relative);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

// Only inspect the files already unpacked by the original --use-api download.
// This does not fetch, deploy, invoke, read credentials or extract an eszip.
export function verifyOriginalCompanyProviderSource({
  sourceFunctionsRoot, providerFunctionsRoot, before, after, commit,
}) {
  if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit)) fail('PROTECTED_COMMIT_INVALID');
  const first = identity(before);
  const last = identity(after);
  if (first.version !== last.version || first.hash !== last.hash) fail('PROVIDER_IDENTITY_CHANGED');
  const files = FILES.map(relative => {
    const source = readRegularSource(sourceFunctionsRoot, relative, 'SOURCE');
    const provider = readRegularSource(providerFunctionsRoot, relative, 'PROVIDER');
    if (!source.equals(provider)) fail('PROVIDER_SOURCE_MISMATCH', relative);
    return {
      path: relative,
      source_sha256: createHash('sha256').update(source).digest('hex'),
      provider_sha256: createHash('sha256').update(provider).digest('hex'),
    };
  });
  return {
    contract: 'original-company-learning-provider-source-v1',
    result: 'BYTE_FOR_BYTE_STABLE_PROVIDER',
    protected_main_sha: commit,
    function: FUNCTION,
    provider_status: 'ACTIVE',
    provider_version: first.version,
    runtime_sha256: first.hash,
    files,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 5) fail('SOURCE_PROOF_ARGUMENTS_INVALID');
    const [sourceFunctionsRoot, providerFunctionsRoot, beforeFile, afterFile, commit] = args;
    const proof = verifyOriginalCompanyProviderSource({
      sourceFunctionsRoot, providerFunctionsRoot, commit,
      before: JSON.parse(readFileSync(beforeFile, 'utf8')),
      after: JSON.parse(readFileSync(afterFile, 'utf8')),
    });
    process.stdout.write(JSON.stringify(proof) + '\n');
  } catch (error) {
    process.stderr.write(JSON.stringify({
      function: FUNCTION, result: 'UNPROVEN',
      reason: error instanceof SourceProofError ? error.code : 'SOURCE_PROOF_INPUT_UNREADABLE',
      ...(error instanceof SourceProofError && error.path ? { path: error.path } : {}),
    }) + '\n');
    process.exitCode = 1;
  }
}
