import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {classifyTerminalReleaseScope,isMigrationAndNonRuntimeScope} from '../tools/delivery/terminal-release-scope.mjs';
import {resolveEdgeRuntimeFunctions} from '../tools/supabase/edge-runtime-scope.mjs';

const workflow=readFileSync('.github/workflows/obligation-terminal-closure.yml','utf8');
const config=readFileSync('supabase/config.toml','utf8');

const migration='supabase/migrations/20261207093000_original_verified_learning_observation_replay_v1.sql';
const combinedSupabase=[
  'supabase/functions/_shared/example.mjs',migration,
  'tools/supabase/example-verifier.mjs','tests/brain-example.test.mjs',
  'brain/learning/example.json','docs/changes/example.md'
];

function workflowRunBody(name){
  const marker=`      - name: ${name}\n`;
  const start=workflow.indexOf(marker);
  assert.notEqual(start,-1,`original workflow step exists: ${name}`);
  const next=workflow.indexOf('\n      - name:',start+marker.length);
  const step=workflow.slice(start,next===-1?undefined:next);
  const run=step.indexOf('        run: |\n');
  assert.notEqual(run,-1,`original workflow step has a shell body: ${name}`);
  return step.slice(run+'        run: |\n'.length).split('\n')
    .map(line=>line.startsWith('          ')?line.slice(10):line).join('\n');
}

function runProductionScope({paths=combinedSupabase,required='true',readbacks,
  ancestorStatus='0',runtimeStatus='0'}={}){
  const dir=mkdtempSync(path.join(tmpdir(),'terminal-release-scope-'));
  const output=path.join(dir,'output');
  writeFileSync(output,'');
  const fixtureGit=`#!/bin/sh
case "$1 $2" in
  'diff --name-only') printf '%s\\n' "$FIXTURE_CHANGED_PATHS" ;;
  'fetch origin') ;;
  'rev-parse origin/main') printf '%s\\n' "$MERGE_SHA" ;;
  'merge-base --is-ancestor') exit "$FIXTURE_ANCESTOR_STATUS" ;;
  'diff --quiet') exit "$FIXTURE_RUNTIME_STATUS" ;;
  *) echo "UNEXPECTED_GIT_CALL:$*" >&2; exit 97 ;;
esac
`;
  for(const [name,body] of Object.entries({git:fixtureGit,
    gh:'#!/bin/sh\necho NETLIFY_READBACK_REQUIRED >&2\nexit 96\n',
    curl:'#!/bin/sh\necho UNEXPECTED_HTTP_CALL >&2\nexit 97\n',
    sleep:'#!/bin/sh\necho UNEXPECTED_WAIT >&2\nexit 97\n'})){
    const file=path.join(dir,name);writeFileSync(file,body);chmodSync(file,0o755);
  }
  try{
    const result=spawnSync('bash',['-c',workflowRunBody('Wait for canonical production release readback')],{
      encoding:'utf8',timeout:10000,env:{PATH:dir+path.delimiter+process.env.PATH,
        MERGE_SHA:'a'.repeat(40),DELIVERY_LANE:'backend',GITHUB_OUTPUT:output,GITHUB_REPOSITORY:'fixture/repository',
        PROVIDER_READBACK_REQUIRED:required,
        PROVIDER_READBACKS:JSON.stringify(readbacks??[{state:'ACTIVE',version:1,runtime_sha256:'b'.repeat(64)}]),
        FIXTURE_CHANGED_PATHS:paths.join('\n'),FIXTURE_ANCESTOR_STATUS:ancestorStatus,
        FIXTURE_RUNTIME_STATUS:runtimeStatus}
    });
    assert.ifError(result.error);
    return {...result,output:readFileSync(output,'utf8')};
  }finally{rmSync(dir,{recursive:true,force:true});}
}

test('non-runtime governance and CI changes do not require a fake Netlify release',()=>{
  const backend=classifyTerminalReleaseScope([
    'tools/brain-delivery-system.mjs',
    'tests/brain-change-scoped-release-lanes.test.mjs',
    'brain/learning/2026-10-08-ci-heartbeat-lane-scope-v1.json',
    'docs/changes/2026-10-08-ci-heartbeat-lane-scope-v1.md'
  ]);
  assert.deepEqual(backend,{website:false,edge:false,other:false,non_runtime:true});
  const collector=classifyTerminalReleaseScope([
    'tools/delivery/ci-calibration-engine.mjs',
    'scripts/brain/powerhouse-ci-intelligence.mjs',
    'tests/brain-ci-calibration-engine-v1.test.mjs'
  ]);
  assert.deepEqual(collector,backend);
  assert.match(workflow,/if \[ "\$non_runtime" = true \]; then/);
  assert.match(workflow,/NON_RUNTIME_MAIN_READBACK_PROVEN/);
  assert.doesNotMatch(workflow,/if \[ "\$\{DELIVERY_LANE\}" = "automation" \] && \[ "\$non_runtime" = true \]/);
});

test('unknown backend, actual website, and Supabase runtime remain fail closed',()=>{
  assert.deepEqual(classifyTerminalReleaseScope(['config/unrecognized-live-engine.json']),
    {website:false,edge:false,other:true,non_runtime:false});
  const website=classifyTerminalReleaseScope(['platform/api/connector-handler.mjs']);
  assert.equal(website.website,true);
  const edge=classifyTerminalReleaseScope(['supabase/functions/powerhouse-runtime/index.ts']);
  assert.equal(edge.edge,true);
});

test('Supabase-only source changes require Edge provider and not Netlify',()=>{
  assert.deepEqual(classifyTerminalReleaseScope([
    'supabase/functions/powerhouse-composio-linkedin-setup/index.ts',
    'tests/brain-linkedin-org-scope-workspace-isolation-v1.test.mjs',
    'brain/learning/2026-10-08-linkedin-org-scope-workspace-isolation-v1.json'
  ]),{website:false,edge:true,other:false,non_runtime:false});
});

test('Edge plus exact SQL migrations keeps runtime and both Supabase proof routes',()=>{
  assert.deepEqual(classifyTerminalReleaseScope(combinedSupabase),
    {website:false,edge:true,other:false,non_runtime:false});
  assert.equal(isMigrationAndNonRuntimeScope(combinedSupabase),false);
  assert.equal(classifyTerminalReleaseScope([migration]).non_runtime,false);
  assert.equal(isMigrationAndNonRuntimeScope([migration]),true);
});

test('combined Supabase scope executes the original Edge and main proof branch',()=>{
  const result=runProductionScope();
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/SUPABASE_ONLY_PROVIDER_AND_MAIN_READBACK_PROVEN/);
  assert.match(result.output,/^mode=github_main$/m);
  assert.match(result.output,/^verified=true$/m);
  assert.doesNotMatch(result.stdout+result.stderr,/NON_RUNTIME_MAIN_READBACK_PROVEN|NETLIFY_READBACK_REQUIRED/);
});

test('combined Supabase scope still rejects missing provider proof and changed main runtime',()=>{
  for(const [input,error] of [
    [{required:'false'},'SUPABASE_ONLY_PROVIDER_READBACK_REQUIRED'],
    [{readbacks:[]},'SUPABASE_ONLY_PROVIDER_READBACK_INVALID'],
    [{readbacks:[{state:'ACTIVE',version:1,runtime_sha256:'invalid'}]},'SUPABASE_ONLY_PROVIDER_READBACK_INVALID'],
    [{ancestorStatus:'1'},'SUPABASE_ONLY_MAIN_CONTAINMENT_NOT_PROVEN'],
    [{runtimeStatus:'1'},'SUPABASE_ONLY_RUNTIME_SUPERSEDED']
  ]){
    const result=runProductionScope(input);
    assert.equal(result.status,78,result.stdout+result.stderr);
    assert.ok(result.stdout.includes(error),result.stdout+result.stderr);
    assert.doesNotMatch(result.output,/verified=true/);
  }
});

test('website, unknown runtime and malformed SQL retain the original Netlify proof route',()=>{
  for(const extra of ['netlify/functions/example.mjs','unknown-runtime/example.mjs',
    'supabase/migrations/not_a_timestamp.sql','supabase/migrations/20260101000000_Example.sql',
    'supabase/migrations/20260101000000_example.sql.bak','supabase/migrations/nested/20260101000000_example.sql']){
    const result=runProductionScope({paths:[...combinedSupabase,extra]});
    assert.equal(result.status,96,result.stdout+result.stderr);
    assert.match(result.stderr,/NETLIFY_READBACK_REQUIRED/);
    assert.doesNotMatch(result.output,/verified=true/);
  }
});

test('original terminal evidence gate independently requires both migration and Edge readback',()=>{
  const body=workflowRunBody('Persist canonical Brain terminal evidence before terminal claim');
  const match=body.match(/^jq -e '([\s\S]*?)' \/tmp\/control-plane-terminal-readback[.]json/m);
  assert.ok(match,'execute the original durable readback predicate');
  const receipt={ok:true,terminal_state:'FULFILLED',durable_readback_verified:true,
    obligation_id:'fixture-obligation',candidate_head_sha:'c'.repeat(40),main_sha:'a'.repeat(40),
    production_readback_verified:true,production_observed_sha:'a'.repeat(40),
    migration_readback_required:true,migration_readback_verified:true,
    provider_readback_required:true,provider_readback_verified:true};
  for(const [delta,expected] of [[{},0],[{migration_readback_verified:false},1],
    [{migration_readback_required:false},1],[{provider_readback_verified:false},1],
    [{provider_readback_required:false},1],[{durable_readback_verified:false},1]]){
    const result=spawnSync('jq',['-e',match[1]],{encoding:'utf8',input:JSON.stringify({...receipt,...delta}),
      env:{PATH:process.env.PATH,OBLIGATION_ID:receipt.obligation_id,HEAD_SHA:receipt.candidate_head_sha,
        MERGE_SHA:receipt.main_sha,PRODUCTION_OBSERVED_SHA:receipt.production_observed_sha,
        MIGRATION_READBACK_REQUIRED:'true',PROVIDER_READBACK_REQUIRED:'true'}});
    assert.ifError(result.error);
    assert.equal(result.status,expected,JSON.stringify(delta)+result.stderr);
  }
});

test('Supabase-only delivery includes both deployment toolchain files without a Netlify dependency',()=>{
  const scope=classifyTerminalReleaseScope([
    'supabase/config.toml',
    'tools/delivery/terminal-release-scope.mjs',
    'tools/supabase/edge-runtime-scope.mjs',
    '.github/workflows/obligation-terminal-closure.yml',
    'brain/learning/test-record.json',
    'docs/changes/test-note.md',
    'tests/brain-terminal-release-authority-scoped-v1.test.mjs'
  ]);
  assert.deepEqual(scope,{website:false,edge:true,other:false,non_runtime:false});
});

test('website-only changes require Netlify, not Supabase',()=>{
  const scope=classifyTerminalReleaseScope(['netlify/functions/connector-readiness.mjs','docs/changes/release.md']);
  assert.equal(scope.website,true);
  assert.equal(scope.edge,false);
});

test('mixed changes require both deployment authorities',()=>{
  const scope=classifyTerminalReleaseScope([
    'supabase/functions/powerhouse-composio-linkedin-setup/index.ts',
    'netlify/functions/connector-readiness.mjs'
  ]);
  assert.equal(scope.website,true);
  assert.equal(scope.edge,true);
  assert.equal(scope.other,false);
});

test('unknown production paths never qualify for a Supabase-only fast path',()=>{
  const scope=classifyTerminalReleaseScope([
    'supabase/functions/powerhouse-composio-linkedin-setup/index.ts',
    'new-runtime/adapter.ts'
  ]);
  assert.equal(scope.other,true);
});

test('governance-only path stays non-runtime and empty change scope fails',()=>{
  assert.equal(classifyTerminalReleaseScope(['docs/changes/test.md','tests/delivery.test.mjs']).non_runtime,true);
  assert.throws(()=>classifyTerminalReleaseScope([]),/TERMINAL_MERGE_CHANGE_SCOPE_EMPTY/);
});

test('directly changed undeclared Edge function cannot silently become not applicable',()=>{
  const resolved=resolveEdgeRuntimeFunctions({
    changedPaths:['supabase/functions/unregistered-function/index.ts'],
    configText:'[functions.some-other-function]\nverify_jwt = true'
  });
  assert.deepEqual(resolved,['unregistered-function']);
});

test('LinkedIn company setup Edge function is under canonical production inventory',()=>{
  assert.ok(config.includes('[functions.powerhouse-composio-linkedin-setup]'));
  assert.ok(config.includes('entrypoint = "./functions/powerhouse-composio-linkedin-setup/index.ts"'));
});

test('terminal workflow requires provider version/hash, main lineage and Netlify when appropriate',()=>{
  assert.match(workflow,/classifyTerminalReleaseScope/);
  assert.match(workflow,/SUPABASE_ONLY_PROVIDER_READBACK_REQUIRED/);
  assert.match(workflow,/SUPABASE_ONLY_PROVIDER_READBACK_INVALID/);
  assert.match(workflow,/SUPABASE_ONLY_RUNTIME_SUPERSEDED/);
  assert.match(workflow,/PRODUCTION_DESCENDANT_READBACK_NOT_PROVEN/);
  assert.match(workflow,/PROVIDER_READBACK_REQUIRED/);
});

test('migration plus evidence and verifier-only system map requires only Supabase provider proof',()=>{
  const migration='supabase/migrations/20261008162000_self_evolving_learning_candidate_bridge_v1.sql';
  const evidence=[
    migration,
    'platform/system-map/canonical-system-map.mjs',
    '.agents/skills/powerhouse-self-improvement-layer/SKILL.md',
    'tests/brain-self-evolving-learning-candidate-bridge-v1.test.mjs',
    'brain/learning/2026-10-08-self-evolving-learning-candidate-bridge-v1.json',
    'docs/changes/2026-10-08-self-evolving-learning-candidate-bridge-v1.md'
  ];
  assert.equal(isMigrationAndNonRuntimeScope(evidence),true);
  assert.equal(isMigrationAndNonRuntimeScope([migration]),true);
  assert.equal(isMigrationAndNonRuntimeScope(['docs/only.md']),false);
  assert.equal(isMigrationAndNonRuntimeScope([...evidence,'netlify/functions/connector-readiness.mjs']),false);
  assert.equal(isMigrationAndNonRuntimeScope([...evidence,'supabase/functions/real-runtime/index.ts']),false);
  assert.equal(isMigrationAndNonRuntimeScope([...evidence,'new-runtime/unknown.ts']),false);
  assert.equal(isMigrationAndNonRuntimeScope(['supabase/migrations/not_a_timestamp.sql']),false);
  assert.match(workflow,/isMigrationAndNonRuntimeScope/);
  assert.match(workflow,/migration_provider_only/);
  assert.match(workflow,/node tools\/delivery\/supabase-migration-production-readback[.]mjs/);
});
