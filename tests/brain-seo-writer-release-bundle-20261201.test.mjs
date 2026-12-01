import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWriterCandidate } from '../scripts/ci/repo-writer-candidate.mjs';
import { buildSeoWriterReleaseBundle } from '../scripts/ci/seo-writer-release-bundle.mjs';
import { compileClosurePlan } from '../tools/delivery/integration-bundle-compiler.mjs';
const policy=JSON.parse(readFileSync('config/powerhouse-integration-bundle-v1.json','utf8'));
const base='a'.repeat(40);
function candidate(files=['netlify.toml','sitemap.xml']) {
  return createWriterCandidate({writer:'seo-controle',baseSha:base,rollbackSha:base,runId:'46514454164',changedFiles:files,allowedFiles:['netlify.toml','sitemap.xml']});
}
test('SEO original writer emits canonical metadata and all three closure paths, preserving identity',()=>{
  const c=candidate(), input={candidate:c,patchSha256:'b'.repeat(64),integrationPolicy:policy};
  const b=buildSeoWriterReleaseBundle(input);
  assert.deepEqual(b,buildSeoWriterReleaseBundle(input));
  assert.equal(b.branch,c.branch);
  assert.ok(b.body.includes('Obligation-ID: '+c.idempotencyKey));
  assert.ok(b.body.includes('Base-SHA: '+base));
  assert.ok(b.body.includes('Scope-Budget: 5'));
  assert.ok(b.body.includes('Writer-Lease-State: NONE'));
  assert.equal(b.paths.length,5);
  assert.equal(compileClosurePlan({changedPaths:b.paths,policy,obligationId:c.idempotencyKey}).ready,true);
  const learning=JSON.parse(Object.entries(b.artifacts).find(([p])=>p.startsWith('brain/learning/'))[1]);
  assert.equal(learning.evidence.production_verified,false);
  assert.equal(learning.evidence.material_patch_sha256,'b'.repeat(64));
});
test('SEO writer rejects invalid digest, missing material, unauthorized paths, incomplete policy',()=>{
  const build=(c,hash='b'.repeat(64),p=policy)=>buildSeoWriterReleaseBundle({candidate:c,patchSha256:hash,integrationPolicy:p});
  assert.throws(()=>build(candidate(),'bad'),/PATCH_DIGEST_INVALID/);
  assert.throws(()=>build(candidate([])),/MATERIAL_SCOPE_INVALID/);
  assert.throws(()=>build(candidate(['.github/workflows/x.yml'])),/UNAPPROVED_CHANGED_FILE/);
  assert.throws(()=>build(candidate(),'b'.repeat(64),{...policy,closureArtifacts:{...policy.closureArtifacts,additional:['missing/']}}),/CLOSURE_INCOMPLETE/);
});
test('SEO workflow builds bundle before committing and publishes canonical PR body only',()=>{
  const w=readFileSync('.github/workflows/seo-controle.yml','utf8');
  assert.match(w,/writeSeoWriterReleaseBundle/);
  assert.match(w,/--body-file/);
  assert.ok(w.indexOf('writeSeoWriterReleaseBundle')<w.indexOf('git commit -m'));
  assert.match(w,/git push origin "HEAD:\$CANDIDATE_BRANCH"/);
  assert.match(w,/dispatch-repo-writer-shadow\.sh/);
  assert.match(w,/steps\.controle\.outcome == 'success'/);
});
