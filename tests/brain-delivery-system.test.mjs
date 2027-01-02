import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import * as deliverySystem from '../tools/brain-delivery-system.mjs';

const { createDeliveryPlan, discoverBrainMembership, evaluateBranchDrift, deriveConflictContracts } = deliverySystem;

test('backend website and portal changes become independently promotable v2 lanes', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths:['platform/api/brain-gateway.mjs','components/header/template.html','portal/core.mjs'], headSha:'abcdef1234567890', policy });
  assert.equal(plan.contractVersion, 'BRAIN-DELIVERY-v2');
  assert.equal(plan.traceId, 'delivery|abcdef123456');
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend','portal','website']);
  assert.equal(plan.integration.required, true);
  assert.equal(plan.integration.singleCandidate, false);
  assert.equal(plan.integration.independentPromotion, true);
  assert.equal(plan.lanes.every(lane => lane.independentPromotion === true), true);
  assert.equal(plan.lanes.every(lane => lane.candidateIdentity === 'abcdef1234567890'), true);
  assert.equal(plan.production.exactShaRequired, true);
  assert.equal(plan.production.authority, 'BG169');
  assert.equal(plan.branchPolicy.rebuildOnMainDrift, false);
  assert.equal(plan.registration.required, true);
  assert.equal(plan.registration.autoDiscover, true);
});

test('repository writer static assets are classified as website delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['blog/writer-verification-weekblog-123/index.html','sitemap.xml','data/regelgeving.json']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'feedface12345678', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['website'], `${path} must be website delivery work`);
  }
});

test('canonical site shell tool family is bounded website delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const paths = [
    'tools/site-shell/apply-shell.mjs',
    'tools/site-shell/components.mjs',
    'tools/site-shell/contracts.mjs',
    'tools/site-shell/diagnose-shell-gate.mjs',
    'tools/site-shell/test-shell-components.mjs',
    'tools/controleer-site-ui.mjs',
    'tools/normaliseer-site-ui.mjs',
    'tools/prijzen-uit-de-homepage.mjs'
  ];
  for (const path of paths) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'51e5e11a12345678', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['website'], `${path} must be website delivery work`);
  }
  assert.throws(() => createDeliveryPlan({ changedPaths:['tools/unowned-future-runtime.mjs'], headSha:'51e5e11a12345678', policy }), /unclassified delivery path/, 'website classification must remain bounded and fail closed for unrelated tools');
});

test('future Supabase governance tools are automatically classified as backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['tools/supabase-performance-governor.mjs','tools/supabase-future-optimizer.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
});

test('platform promotion gate and its regression test are backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['tools/platform-promotion-activation-gate.mjs','tests/platform-promotion-activation-gate.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
});

test('Agent Fabric regression tests are backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['tests/agent-fabric.test.mjs','tests/agent-fabric-gateway.test.mjs','tests/agent-fabric-team-memory.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
});

test('predictive production lineage regression remains backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const path = 'tests/brain-predictive-production-lineage.test.mjs';
  const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend']);
});

test('non-overlapping main drift never causes a branch rebuild', () => {
  assert.deepEqual(evaluateBranchDrift({ featurePaths:['portal/render-offer.mjs','tests/portal-native-legacy-batch-11.test.mjs'], mainDriftPaths:['blog/index.html','assets/css/powerhouse-kosten.css'], featureContracts:[], mainDriftContracts:[], mergeable:true }), { action:'KEEP_TESTED_FEATURE', reason:'non-overlapping-main-drift', overlap:[], contractOverlap:[] });
});

test('only actual file overlap or merge conflict requires synchronization', () => {
  assert.deepEqual(evaluateBranchDrift({ featurePaths:['portal/app.mjs'], mainDriftPaths:['portal/app.mjs','blog/index.html'], featureContracts:[], mainDriftContracts:[], mergeable:true }), { action:'SYNC_REQUIRED', reason:'changed-path-overlap', overlap:['portal/app.mjs'], contractOverlap:[] });
  assert.equal(evaluateBranchDrift({ featurePaths:['portal/app.mjs'], mainDriftPaths:[], featureContracts:[], mainDriftContracts:[], mergeable:false }).reason, 'merge-conflict');
});

test('different files in the same declared conflict contract require synchronization', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const featurePaths = ['tools/brain-delivery-system.mjs'];
  const mainDriftPaths = ['brain/contracts/delivery-v2.schema.json'];
  const featureContracts = deriveConflictContracts(featurePaths, policy);
  const mainDriftContracts = deriveConflictContracts(mainDriftPaths, policy);
  assert.ok(featureContracts.includes('delivery-control-plane'));
  assert.ok(mainDriftContracts.includes('delivery-control-plane'));
  assert.deepEqual(evaluateBranchDrift({ featurePaths, mainDriftPaths, featureContracts, mainDriftContracts, mergeable:true }), { action:'SYNC_REQUIRED', reason:'declared-contract-overlap', overlap:[], contractOverlap:['delivery-control-plane'] });
});

test('schema domains can conflict without touching the same file', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  assert.deepEqual(deriveConflictContracts(['supabase/migrations/20260830_roles.sql'], policy), ['supabase-schema']);
  assert.deepEqual(deriveConflictContracts(['supabase/migrations/20260830_tenants.sql'], policy), ['supabase-schema']);
  assert.deepEqual(deriveConflictContracts(['make/contracts/customer-sync.schema.json'], policy), ['make-contract']);
  assert.deepEqual(deriveConflictContracts(['notion/contracts/customer-map.schema.json'], policy), ['notion-contract']);
  assert.deepEqual(deriveConflictContracts(['integrations/dataforseo/contracts/search.schema.json'], policy), ['dataforseo-contract']);
});


test('AGENTS contract changes are automation-scoped instead of four-lane runtime fan-out', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths:['AGENTS.md'], headSha:'a11ce1234567890b', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation']);
});

test('shared contract changes fan out to every affected governance lane without one release candidate', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths:['config/outcome-obligations.json'], headSha:'1234567890abcdef', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation','backend','portal','website']);
  assert.equal(plan.integration.singleCandidate, false);
});

test('new agents and workflow scenarios are automatically visible as Brain members', async () => {
  const membership = discoverBrainMembership({ registeredComponents:[{ key:'BG169', id:7137190, status:'active' }], agents:[{ id:'agent-new-builder', domains:['Website'] }], workflows:['.github/workflows/new-builder.yml'] });
  assert.deepEqual(membership.map(item => item.componentKey), ['agent:agent-new-builder','brain:BG169','github-workflow:new-builder']);
  assert.equal(membership.every(item => item.brainContractVersion === 'brain.v1'), true);
  assert.equal(membership.every(item => item.deliveryContractVersion === 'BRAIN-DELIVERY-v2'), true);
  assert.equal(membership.every(item => item.costManaged === true), true);
  assert.equal(membership.every(item => item.outcomeWritebackRequired === true), true);
});

test('unknown active delivery work fails closed before production', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  assert.throws(() => createDeliveryPlan({ changedPaths:['unowned/new-system.mjs'], headSha:'abcdef1234567890', policy }), /unclassified delivery path/);
});

test('canonical chat learning checkpoints are shared Brain governance work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const path = 'docs/powerhouse-chat-learning-checkpoint-2026-08-30.md';
  const plan = createDeliveryPlan({ changedPaths:[path], headSha:'c0ffee1234567890', policy });
  assert.deepEqual(plan.ignoredPaths, []);
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation','backend','portal','website']);
  assert.equal(plan.integration.required, true);
});

test('a future unmapped workflow defaults to backend control-plane without product-lane fan-out', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths:['.github/workflows/future-agent-scenario.yml'], headSha:'fedcba1234567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend']);
});

test('legacy customer portal changes belong to the portal lane', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths:['klantportaal.html'], headSha:'1234abcdef567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['portal']);
});

test('delivery workflow executes changed lanes in parallel and enforces moving-main drift before production handoff', async () => {
  const workflow = await readFile('.github/workflows/unified-brain-delivery.yml', 'utf8');
  assert.match(workflow, /fromJSON\(needs\.plan\.outputs\.matrix\)/);
  assert.match(workflow, /needs:\s*plan/);
  assert.match(workflow, /branch-drift/);
  assert.match(workflow, /current_main/);
  assert.match(workflow, /node tools\/brain-delivery-system\.mjs/);
  assert.match(workflow, /node scripts\/brain\/test-all\.mjs/);
  assert.match(workflow, /BG169/);
  assert.match(workflow, /BG168/);
  assert.match(workflow, /BG167/);
});

test('GitHub and Netlify are explicit governed Brain delivery platforms', async () => {
  const registry = JSON.parse(await readFile('docs/brain/component-registry.json', 'utf8'));
  const platforms = new Map(registry.components.map(component => [component.key, component]));
  for (const key of ['PLATFORM_GITHUB','PLATFORM_NETLIFY']) {
    assert.equal(platforms.get(key)?.status, 'active', `${key} must be active`);
    assert.equal(platforms.get(key)?.brain_contract_version, 'brain.v1');
    assert.equal(platforms.get(key)?.cortex, 'PRODUCTION_RELIABILITY');
  }
});

test('Netlify deploy source rejects a linked worktree before upload', () => {
  assert.equal(typeof deliverySystem.evaluateNetlifyDeploySource, 'function');
  assert.deepEqual(deliverySystem.evaluateNetlifyDeploySource({ gitDir:'/repo/.git/worktrees/feature', gitCommonDir:'/repo/.git', headSha:'a'.repeat(40), expectedSha:'a'.repeat(40), treeSha:'b'.repeat(40) }), { ok:false, state:'DEPLOY_SOURCE_REJECTED', action:'STAGE_STANDALONE_EXACT_SHA', reason:'linked_git_worktree' });
});

test('Netlify deploy source accepts only a standalone exact-SHA checkout', () => {
  assert.deepEqual(deliverySystem.evaluateNetlifyDeploySource({ gitDir:'/deploy/.git', gitCommonDir:'/deploy/.git', headSha:'a'.repeat(40), expectedSha:'a'.repeat(40), treeSha:'b'.repeat(40) }), { ok:true, state:'DEPLOY_SOURCE_READY', action:'DEPLOY_EXACT_SHA', headSha:'a'.repeat(40), treeSha:'b'.repeat(40) });
  assert.deepEqual(deliverySystem.evaluateNetlifyDeploySource({ gitDir:'/deploy/.git', gitCommonDir:'/deploy/.git', headSha:'c'.repeat(40), expectedSha:'a'.repeat(40), treeSha:'b'.repeat(40) }), { ok:false, state:'DEPLOY_SOURCE_REJECTED', action:'CHECKOUT_EXACT_SHA', reason:'head_sha_mismatch' });
});

test('deploy-preflight CLI reports the actual Git source topology and governance requires it', async () => {
  const head = spawnSync('git', ['rev-parse','HEAD'], { encoding:'utf8' }).stdout.trim();
  const gitDir = spawnSync('git', ['rev-parse','--git-dir'], { encoding:'utf8' }).stdout.trim();
  const commonDir = spawnSync('git', ['rev-parse','--git-common-dir'], { encoding:'utf8' }).stdout.trim();
  const linked = resolve(gitDir) !== resolve(commonDir);
  const result = spawnSync(process.execPath, ['tools/brain-delivery-system.mjs','deploy-preflight','--sha',head], { encoding:'utf8' });
  const governance = await readFile('docs/brain/agent-rules-archive-2026.md', 'utf8');
  assert.equal(result.status, linked ? 1 : 0);
  assert.match(linked ? result.stderr : result.stdout, linked ? /STAGE_STANDALONE_EXACT_SHA/ : /DEPLOY_SOURCE_READY/);
  assert.match(governance, /brain-delivery-system\.mjs deploy-preflight --sha/);
});

test('Revenue Content Intelligence artifacts are narrowly classified as backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json','utf8'));
  for (const path of ['tests/revenue-content-intelligence.test.mjs','data/revenue-content-experiment-policy.json']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abcdef1234567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
  assert.throws(
    () => createDeliveryPlan({ changedPaths:['data/unowned-future-content.json'], headSha:'abcdef1234567890', policy }),
    /unclassified delivery path/,
    'classification must remain fail closed for unrelated data files'
  );
});



test('growth intelligence architecture evidence and tests are classified without weakening fail-closed delivery', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const docsPlan = createDeliveryPlan({ changedPaths:['docs/growth-revenue-os-architecture.md'], headSha:'abc123def4567890', policy });
  assert.deepEqual(docsPlan.lanes, []);
  assert.deepEqual(docsPlan.nonExecutableSharedPaths, ['docs/growth-revenue-os-architecture.md']);
  for (const path of ['tests/growth-intelligence-engine.test.mjs','tests/growth-intelligence-daily.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend']);
  }
  assert.throws(() => createDeliveryPlan({ changedPaths:['docs/unowned-growth-runtime.md'], headSha:'abc123def4567890', policy }), /unclassified delivery path/);
});

test('Notion synced-post migration replay regressions are backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const path = 'tests/notion-synced-posts-migration-reproducibility.test.mjs';
  const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend']);
});


test('security operations proof paths are backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['scripts/security-operations-proof.mjs','tests/security-operations-proof.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'5ec0a1234567890a5ec0a1234567890a5ec0a123', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
});


test('page generator fixes are website delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['tools/apply-tabbladen.mjs','tools/bouw-inhoudspaginas.mjs','tools/bouw-losse-paginas.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abcdef1234567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['website'], `${path} must be website delivery work`);
  }
});


test('delivery control-plane maintenance remains backend-only and never fabricates website deployment scope', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of [
    '.github/workflows/obligation-terminal-closure.yml',
    '.github/workflows/production-release-readback.yml',
    'brain/contracts/production-readback-v1.json',
    'tools/brain-delivery-system.mjs',
    'tools/delivery-required-test-suites.mjs',
  ]) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'decafbad12345678', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must remain backend-only control-plane work`);
  }
});

test('Supabase terminal hardening does not require website lane when combined with delivery control-plane workflow changes', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:[
      '.github/workflows/obligation-terminal-closure.yml',
      'supabase/functions/growth-datahub-ingest/index.ts',
      'supabase/migrations/20260918143758_powerhouse_supabase_migration_readback_v1.sql',
      'tests/brain-control-plane-supabase-terminal-readback-v1.test.mjs'
    ],
    headSha:'decafbad12345678',
    policy
  });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend']);
});


test('regulatory workers and their regressions are automation delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['tools/regulatory-source-monitor.py','tools/regulatory-brain-ingest.py','tests/regulatory-organism-feed.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation'], `${path} must be automation delivery work`);
  }
});


test('regulatory workflows remain narrowly automation-scoped', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of [
    'tools/regulatory-source-monitor.py',
    'tools/regulatory-brain-ingest.py',
    'tests/regulatory-organism-feed.test.mjs',
    '.github/workflows/regulatory-source-watch.yml',
    '.github/workflows/regelgeving-bijwerken.yml',
    '.github/workflows/lane-automation.yml'
  ]) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation'], `${path} must remain automation-only`);
  }
});


test('closure learning evidence does not fan automation control-plane work into portal and website lanes', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:[
      '.github/workflows/obligation-terminal-closure.yml',
      'brain/learning/2026-09-19-lane-aware-terminal-readback-v1.json',
      'docs/changes/2026-09-19-lane-aware-terminal-readback-v1.md',
      'docs/development-ledger-events/2026-09-19-lane-aware-terminal-readback-v1.md',
      'tests/github-delivery-state-machine-terminal-closure.test.mjs'
    ],
    headSha:'15459cd89295612b',
    policy
  });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation','backend']);
  assert.deepEqual(plan.nonExecutableSharedPaths, [
    'brain/learning/2026-09-19-lane-aware-terminal-readback-v1.json',
    'docs/changes/2026-09-19-lane-aware-terminal-readback-v1.md'
  ]);
});

test('learning-only writeback remains non-executable and is handled by skill projection instead of runtime lanes', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:['brain/learning/2026-09-19-example.json'],
    headSha:'15459cd89295612b',
    policy
  });
  assert.deepEqual(plan.lanes, []);
  assert.deepEqual(plan.nonExecutableSharedPaths, ['brain/learning/2026-09-19-example.json']);
});


test('ignored development ledger evidence never activates shared runtime lanes', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:[
      'docs/development-ledger-events/2026-09-19-example.md',
      '.github/workflows/obligation-terminal-closure.yml',
      'tests/github-delivery-state-machine-terminal-closure.test.mjs'
    ],
    headSha:'e88024ae87db0084',
    policy
  });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation','backend']);
  assert.deepEqual(plan.ignoredPaths, ['docs/development-ledger-events/2026-09-19-example.md']);
});


test('regulatory source state projection is automation delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const path = 'data/regulatory-source-state.json';
  const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation']);
});


test('opportunity scouting runtime and regressions are backend delivery work', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  for (const path of ['scripts/opportunity/opportunity-scout.mjs','tests/opportunity-scout.test.mjs']) {
    const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abc123def4567890', policy });
    assert.deepEqual(plan.lanes.map(lane => lane.id), ['backend'], `${path} must be backend delivery work`);
  }
  assert.throws(
    () => createDeliveryPlan({ changedPaths:['scripts/unowned-opportunity-adjacent.mjs'], headSha:'abc123def4567890', policy }),
    /unclassified delivery path/
  );
});


test('canonical system map is non-executable governance', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:['platform/system-map/canonical-system-map.mjs'],
    headSha:'abc123def4567890',
    policy
  });
  assert.deepEqual(plan.lanes.map(lane => lane.id), []);
  assert.deepEqual(plan.nonExecutableSharedPaths, ['platform/system-map/canonical-system-map.mjs']);
  assert.equal(plan.integration.required, false);
});

test('delivery-control workflow edits stay in control-plane lanes without portal or website fan-out', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({
    changedPaths:[
      '.github/workflows/business-os-foundation.yml',
      '.github/workflows/portal-native-regression-tests.yml',
      '.github/workflows/production-source-snapshot.yml',
      '.github/workflows/powerhouse-delivery-recovery-supervisor.yml',
      '.github/workflows/required-test.yml',
      'AGENTS.md',
      'tests/brain-ci-critical-path-acceleration-v1.test.mjs',
      'tests/brain-delivery-system.test.mjs',
      'tools/brain-delivery-system.mjs'
    ],
    headSha:'c0ffee1234567890',
    policy
  });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['automation','backend']);
});


test('production SQL history is non-executable delivery evidence', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const path = 'docs/production-sql-history/20261006095958_normalize_publication_evidence_objects_v1.sql';
  const plan = createDeliveryPlan({ changedPaths:[path], headSha:'abcdef1234567890', policy });
  assert.deepEqual(plan.lanes, []);
  assert.deepEqual(plan.nonExecutableSharedPaths, [path]);
  assert.equal(plan.integration.required, false);
});

test('root .gitignore is classified to the protected backend lane without widening hidden paths', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const classified = createDeliveryPlan({changedPaths:['.gitignore'], headSha:'abcdef1234567890', policy});
  assert.deepEqual(classified.lanes.map(lane => lane.id), ['backend']);
  assert.throws(
    () => createDeliveryPlan({changedPaths:['.unknown-sensitive-dotfile'], headSha:'abcdef1234567890', policy}),
    /unclassified delivery path/,
    'unknown hidden paths must remain fail-closed'
  );
});

test('business risk scan is an explicitly registered website route, unknown root stays denied', async () => {
  const policy = JSON.parse(await readFile('config/brain-delivery-system.json', 'utf8'));
  const plan = createDeliveryPlan({ changedPaths: ['bedrijfsrisicoscan.html'], headSha: 'abcdef1234567890', policy });
  assert.deepEqual(plan.lanes.map(lane => lane.id), ['website']);
  assert.equal(plan.lanes[0].owner, 'agent-website-ux');
  assert.equal(plan.integration.required, true);
  assert.equal(plan.production.exactShaRequired, true);
  assert.throws(() => createDeliveryPlan({changedPaths:['bedrijfsrisicoscan-not-registered.html'],headSha:'abcdef1234567890',policy}), /unclassified delivery path/);
});
