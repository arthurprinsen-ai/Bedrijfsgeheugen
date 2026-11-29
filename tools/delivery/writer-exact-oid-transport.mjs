import { createHash } from 'node:crypto';
const SHA = /^[a-f0-9]{40}$/;
const HASH = /^[a-f0-9]{64}$/;
const repo = 'arthurprinsen-ai/Bedrijfsgeheugen';
const digest = value => createHash('sha256').update(value).digest('hex');
const mutation = 'mutation ExactRecoveryCommit($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }';
// Transport only: the protected caller must supply independently verified scope and lease.
export function createExactRecoveryCommit({token, fetchImpl = globalThis.fetch}) {
  if (!token || typeof fetchImpl !== 'function') throw Error('GITHUB_CONTEXT_REQUIRED');
  return async function commit({branch, expectedHead, writes, verifyAuthority, readHead, readFile}) {
    if (typeof branch !== 'string' || !branch || branch === 'main' || branch.startsWith('-') || branch.includes('..') || !/^[A-Za-z0-9._/-]+$/.test(branch) || branch.split('/').some(p => !p || p === '.')) throw Error('INVALID_RECOVERY_BRANCH');
    if (!SHA.test(expectedHead || '') || !Array.isArray(writes) || !writes.length || writes.length > 20) throw Error('INVALID_RECOVERY_INPUT');
    if ([verifyAuthority,readHead,readFile].some(f => typeof f !== 'function')) throw Error('AUTHORITY_READBACK_REQUIRED');
    const seen = new Set();
    const additions = writes.map(w => {
      if (!w || typeof w.path !== 'string' || !w.path || w.path.startsWith('/') || w.path.includes('\\') || w.path.split('/').some(p => !p || p === '.' || p === '..') || /^(\.git(?:\/|$)|\.github\/workflows\/|supabase\/migrations\/|supabase\/migration-history\.lock\.json$|config\/brain-writer-approved-)/.test(w.path) || seen.has(w.path)) throw Error('INVALID_RECOVERY_PATH');
      if (typeof w.content !== 'string' || !HASH.test(w.contentSha256 || '') || digest(w.content) !== w.contentSha256) throw Error('PATCH_DIGEST_MISMATCH');
      seen.add(w.path);
      return {path:w.path, contents:Buffer.from(w.content,'utf8').toString('base64')};
    });
    if (await readHead(branch) !== expectedHead) throw Error('HEAD_DRIFT');
    // Caller must revalidate exact manifest scope, main epoch and active fenced lease.
    const scope = Object.freeze(writes.map(w => Object.freeze({path:w.path,contentSha256:w.contentSha256})));
    if (await verifyAuthority({branch,expectedHead,scope}) !== true) throw Error('AUTHORITY_DENIED');
    const response = await fetchImpl('https://api.github.com/graphql',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query:mutation,variables:{input:{branch:{repositoryNameWithOwner:repo,branchName:branch},expectedHeadOid:expectedHead,message:{headline:'fix(brain): apply independently authorized recovery patch'},fileChanges:{additions}}}})});
    if (!response.ok) throw Error('GITHUB_EXACT_CAS_HTTP_'+response.status);
    const result = await response.json();
    const oid = result?.data?.createCommitOnBranch?.commit?.oid;
    if (result?.errors?.length || !SHA.test(oid || '') || oid === expectedHead) throw Error('GITHUB_EXACT_CAS_UNCONFIRMED');
    if (await readHead(branch) !== oid) throw Error('GITHUB_HEAD_READBACK_MISMATCH');
    for (const file of scope) {
      const actual = await readFile(file.path,oid);
      if (typeof actual !== 'string' || digest(actual) !== file.contentSha256) throw Error('GITHUB_CONTENT_READBACK_MISMATCH');
    }
    return {applied:true,newHead:oid,mergeAuthorized:false,productionVerified:false};
  };
}
