import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { validateWriterCandidate } from './repo-writer-candidate.mjs';
import { validateWriterPaths } from './repo-writer-policy.mjs';
import { compileClosurePlan, compilePrContract } from '../../tools/delivery/integration-bundle-compiler.mjs';

export const SEO_WRITER_MATERIAL = Object.freeze(['netlify.toml', 'sitemap.xml']);
const replay = 'tests/brain-seo-writer-release-bundle-20261201.test.mjs';

export function buildSeoWriterReleaseBundle({candidate, patchSha256, integrationPolicy}) {
  validateWriterCandidate(candidate);
  if (candidate.writer !== 'seo-controle' || !/^\d+$/.test(candidate.runId)) throw Error('SEO_WRITER_IDENTITY_INVALID');
  if (!/^[a-f0-9]{64}$/.test(patchSha256)) throw Error('SEO_WRITER_PATCH_DIGEST_INVALID');
  if (!candidate.changedFiles.length || candidate.changedFiles.some(p => !SEO_WRITER_MATERIAL.includes(p))) throw Error('SEO_WRITER_MATERIAL_SCOPE_INVALID');
  if (candidate.rollbackSha !== candidate.baseSha) throw Error('SEO_WRITER_ROLLBACK_MISMATCH');
  const id = candidate.idempotencyKey;
  const stem = 'seo-writer-release-' + candidate.runId + '-' + id.slice(-16);
  const proof = {
    writer: candidate.writer, run_id: candidate.runId, obligation_id: id,
    base_sha: candidate.baseSha, rollback_sha: candidate.rollbackSha,
    candidate_branch: candidate.branch, material_paths: [...candidate.changedFiles],
    material_patch_sha256: patchSha256, production_verified: false
  };
  const learning = {
    date: new Date().toISOString().slice(0,10), fingerprint: 'powerhouse|delivery|seo-writer-release-bundle|' + candidate.runId + '|' + id.slice(-16),
    version:'v1', type:'POWERHOUSE_LEARNING', maturity:'OBSERVED',
    compiler:{failure_class:'CLASSIFIER_GAP',scope:'DELIVERY',machine_enforceable:true,security_sensitive:false},
    root_cause:'SEO candidates previously omitted canonical PR metadata and closure records (observed #6288). This candidate was prepared by the original writer with exact material scope and the canonical bundle compiler.',
    evidence:proof, evaluation:{historical_replay:[replay]}, affected_paths:['.github/workflows/seo-controle.yml', ...candidate.changedFiles],
    prevention:{canonical_pr_contract:true,closure_compiler_required:true,original_candidate_identity_preserved:true},
    remaining:'Required checks, terminal writer lease, protected merge and independent provider readback are pending.'
  };
  const doc = '# SEO writer candidate ' + candidate.runId + '\n\nObligation: ' + id +
    '\n\nMaterial paths: ' + candidate.changedFiles.join(', ') +
    '\n\nBase and rollback: ' + candidate.baseSha + '\n\nPatch SHA-256: ' + patchSha256 +
    '\n\nOriginal writer generated this candidate only. No merge, provider effect, or terminal closure is asserted. Fresh exact-head checks and BG169 remain mandatory.\n';
  const artifacts = {
    ['brain/learning/' + stem + '.json']: JSON.stringify(learning,null,2)+'\n',
    ['docs/changes/' + stem + '.md']:doc,
    ['docs/development-ledger-events/' + stem + '.md']:doc+'\nState: CANDIDATE_PENDING_VALIDATION.\n'
  };
  const paths = [...candidate.changedFiles,...Object.keys(artifacts)].sort();
  validateWriterPaths(candidate.writer, paths);
  if (!integrationPolicy || integrationPolicy.version !== 'POWERHOUSE-INTEGRATION-BUNDLE-v1') throw Error('SEO_WRITER_INTEGRATION_POLICY_INVALID');
  const closure = compileClosurePlan({changedPaths:paths,policy:integrationPolicy,obligationId:id});
  if (!closure.material || !closure.ready) throw Error('SEO_WRITER_CLOSURE_INCOMPLETE:' + closure.missing.join(','));
  const contract=compilePrContract({metadata:{obligationId:id,deliveryLane:'website',candidateType:'implementation',baseSha:candidate.baseSha,supersedes:null},changedPaths:paths,maxFiles:paths.length});
  return {branch:candidate.branch, paths, artifacts, body:contract.text+'\nWriter-Lease-State: NONE\n\nOriginal SEO writer candidate. Protected BG169 release and provider proof remain pending.\n'};
}
export function writeSeoWriterReleaseBundle({candidate,patchSha256}) {
  const bundle=buildSeoWriterReleaseBundle({candidate,patchSha256,integrationPolicy:JSON.parse(readFileSync('config/powerhouse-integration-bundle-v1.json','utf8'))});
  for (const [file,content] of Object.entries(bundle.artifacts)) {
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,content,{encoding:'utf8',flag:'wx'});
  }
  return bundle;
}
