import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { createHash, webcrypto } from 'node:crypto';
import { test } from 'node:test';

// The production handler, WebCrypto verifier and ZIP parser execute unchanged.
// Only external SDK/network boundaries are substituted with synthetic data.
const source = await readFile(new URL('../supabase/functions/growth-datahub-ingest/index.ts', import.meta.url), 'utf8');
let handler;
let active;
globalThis.__seoAuditSdk = {
  createClient(url, key, options) {
    assert.equal(url,'https://synthetic.example');
    assert.equal(key,'synthetic-service-key');
    active.serviceFetch=options.global.fetch;
    active.clients++;
    return {
      async rpc(name, args) {
        active.writes.push({ name, args: structuredClone(args) });
        if (active.rpcError) return { error: { message: 'synthetic database failure' }, data: null };
        active.row = {
          observation_id: '12345678-1234-4234-8234-123456789abc',
          source_key: args.p_source_key, dedupe_key: args.p_dedupe_key,
          external_event_id: args.p_external_event_id, observed_at: args.p_observed_at,
          evidence: structuredClone(args.p_evidence)
        };
        active.modifyReadback?.(active.row);
        return { error: null, data: active.row.observation_id };
      },
      from(table) {
        assert.equal(table, 'powerhouse_evidence_source_observations');
        const query = {
          select() { return query; },
          eq(key, value) { assert.equal(key, 'observation_id'); assert.equal(value, active.row.observation_id); return query; },
          async maybeSingle() { return { data: active.row, error: null }; }
        };
        return query;
      }
    };
  }
};
globalThis.Deno = {
  serve(value) { handler = value; },
  env: { get(name) { return ({ SUPABASE_URL: 'https://synthetic.example', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service-key' })[name]; } }
};
const sdkImport = "import { createClient } from 'npm:@supabase/supabase-js@2';";
assert.equal(source.split(sdkImport).length, 2);
// The data: module has no filesystem-relative resolution base; retain the
// actual production helper and rebase its relative import to this test's URL.
const publicationImport = "import { resolveCompanyPublication } from './publication-campaign.mjs';";
assert.equal(source.split(publicationImport).length, 2);
const publicationHelper = new URL('../supabase/functions/growth-datahub-ingest/publication-campaign.mjs', import.meta.url).href;
const executable = stripTypeScriptTypes(source
  .replace(sdkImport, 'const { createClient } = globalThis.__seoAuditSdk;')
  .replace(publicationImport, `import { resolveCompanyPublication } from ${JSON.stringify(publicationHelper)};`));
await import(`data:text/javascript;base64,${Buffer.from(executable).toString('base64')}`);
assert.equal(typeof handler, 'function');

const keyPair = await webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const publicKey = { ...await webcrypto.subtle.exportKey('jwk', keyPair.publicKey), kid: 'synthetic-key', use: 'sig', alg: 'RS256' };
const sha = 'a'.repeat(40);
const repo = 'arthurprinsen-ai/Bedrijfsgeheugen';
const workflow = `${repo}/.github/workflows/canonical-brand-shell-live-readback.yml@refs/heads/main`;
const origin = 'https://www.bedrijfsgeheugen.nl';
const action = 'technical_seo_audit_receipt_v1';
const digest = value => createHash('sha256').update(value).digest('hex');
const clone = value => structuredClone(value);
const steps = [
  'Resolve runtime-applicable production commit',
  'Wait for exact Netlify production commit and verify canonical shell + SEO order engine',
  'Verify every public production page is visibly rendered',
  'Production UI visual regression readback',
  'Capture original technical audit receipt context',
  'Retain original production technical SEO report'
];

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Independent fixture encoder uses node:zlib, not the production parser.
function zipFile(bytes, { name = 'sitewide-seo-health-report.json', method = 8, descriptor = true, flags = 0, advertisedSize = bytes.length, extraEntry = false } = {}) {
  const fileName = Buffer.from(name);
  const compressed = method === 8 ? deflateRawSync(bytes) : bytes;
  const bits = flags | (descriptor ? 8 : 0);
  const crc = crc32(bytes);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(bits, 6); local.writeUInt16LE(method, 8);
  if (!descriptor) { local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(advertisedSize, 22); }
  local.writeUInt16LE(fileName.length, 26);
  const dataDescriptor = Buffer.alloc(descriptor ? 16 : 0);
  if (descriptor) { dataDescriptor.writeUInt32LE(0x08074b50, 0); dataDescriptor.writeUInt32LE(crc, 4); dataDescriptor.writeUInt32LE(compressed.length, 8); dataDescriptor.writeUInt32LE(advertisedSize, 12); }
  const content = Buffer.concat([local, fileName, compressed, dataDescriptor]);
  const directory = Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6);
  directory.writeUInt16LE(bits, 8); directory.writeUInt16LE(method, 10); directory.writeUInt32LE(crc, 16);
  directory.writeUInt32LE(compressed.length, 20); directory.writeUInt32LE(advertisedSize, 24); directory.writeUInt16LE(fileName.length, 28);
  const central = Buffer.concat([directory, fileName, ...(extraEntry ? [directory, fileName] : [])]);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(extraEntry ? 2 : 1, 8); end.writeUInt16LE(extraEntry ? 2 : 1, 10);
  end.writeUInt32LE(central.length, 12); end.writeUInt32LE(content.length, 16);
  return Buffer.concat([content, central, end]);
}

function fixture() {
  const now = Math.floor(Date.now() / 1000);
  const at = seconds => new Date((now + seconds) * 1000).toISOString();
  const release = { commit_ref: sha, deploy_id: 'synthetic-production-deploy', context: 'production', contract: 'BRAIN-DELIVERY-v2', production_authority: 'BG169' };
  const state = {
    writes: [], clients: 0, fetches: [], release,
    claims: { iss: 'https://token.actions.githubusercontent.com', aud: 'bedrijfsgeheugen-canonical-technical-seo-audit-v1',
      sub: 'repo:arthurprinsen-ai@236997948/Bedrijfsgeheugen@1303700955:ref:refs/heads/main',
      repository: repo, repository_id: '1303700955', repository_owner_id: '236997948',
      workflow_ref: workflow, workflow_sha: sha, ref: 'refs/heads/main', event_name: 'workflow_dispatch',
      run_id: '12345', run_attempt: '1', sha, iat: now - 10, nbf: now - 10, exp: now + 300 },
    job: { id: 45678, run_id: 12345, run_attempt: 1, head_sha: sha, head_branch: 'main', name: 'production-readback',
      status: 'completed', conclusion: 'success', started_at: at(-300), completed_at: at(-30),
      steps: steps.map((name, index) => ({ name, number: index + 1, status: 'completed', conclusion: 'success' })) },
    artifact: { id: 67890, name: `sitewide-seo-health-production-${sha}-12345-1`, expired: false,
      created_at: at(-60), workflow_run: { id: 12345, repository_id: 1303700955, head_repository_id: 1303700955, head_branch: 'main', head_sha: sha } },
    report: {
      version: 'sitewide-seo-health-v2-20261124', checked_at_utc: at(-120), source: origin,
      source_sha: sha, release_sha: sha, status: 'NO_ERRORS_IN_IMPLEMENTED_RULES', on_page_status: 'NO_ERRORS_IN_IMPLEMENTED_RULES', coverage_complete: true,
      pages: { expected: 2, scanned: 2, error_free: 2, with_errors: 0, missing: [], unexpected: [], duplicates: { sitemap: 0, observations: 0 } },
      issue_counts: { ERROR: 0, WARNING: 4, NOTICE: 2 },
      browser_audit: { status: 'PASSED', expected_checks: 6, observed_checks: 6, coverage_complete: true, missing: [], unexpected: [], duplicate_observations: 0, failures: [] },
      production_identity: { scope: 'CANONICAL_PRODUCTION', status: 'MATCHED', expected_sha: sha, observed_shas: [sha], missing_or_invalid_markers: [] },
      audit_receipt_context: { contract: 'original-technical-seo-audit-context-v1', repository: repo, repository_id: '1303700955', run_id: '12345', run_attempt: 1,
        workflow_sha: sha, expected_production_sha: sha, runtime_mode: 'exact-head', before: clone(release), after: clone(release) }
    }
  };
  return state;
}

async function signedToken(claims, header = {}) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const signingInput = `${encode({ alg: 'RS256', typ: 'JWT', kid: 'synthetic-key', ...header })}.${encode(claims)}`;
  const signature = await webcrypto.subtle.sign('RSASSA-PKCS1-v1_5', keyPair.privateKey, Buffer.from(signingInput));
  return `${signingInput}.${Buffer.from(signature).toString('base64url')}`;
}

async function invoke(state, options = {}) {
  active = state;
  const bytes = options.reportBytes || Buffer.from(JSON.stringify(state.report));
  const zip = options.zip || zipFile(bytes, options.zipOptions);
  state.artifact.size_in_bytes ??= zip.length;
  state.artifact.digest ??= `sha256:${digest(zip)}`;
  state.artifacts ??= { total_count: 1, artifacts: [state.artifact] };
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    state.fetches.push(url);
    assert.equal(new Headers(init.headers).get('authorization'), null, 'metadata/release fetches never receive a credential');
    assert.equal(init.redirect, 'error');
    if (state.fetchOverride) { const result = await state.fetchOverride(url); if (result) return result; }
    if (url === 'https://token.actions.githubusercontent.com/.well-known/jwks') return Response.json({ keys: [publicKey] });
    if (url === `https://api.github.com/repos/${repo}/actions/jobs/45678`) return Response.json(state.job);
    if (url === `https://api.github.com/repos/${repo}/actions/artifacts/67890`) return Response.json(state.artifact);
    if (url === `https://api.github.com/repos/${repo}/actions/runs/12345/artifacts?per_page=100&page=1`) return Response.json(state.artifacts);
    if (url === `${origin}/release.json`) return Response.json(state.release);
    throw new Error('unexpected synthetic fetch: ' + url);
  };
  const body = options.body ?? { action, run_id: '12345', run_attempt: 1, audit_job_id: '45678', artifact_id: options.missing ? null : '67890', archive_base64: options.missing ? null : zip.toString('base64') };
  const authorization = options.authorization ?? `Bearer ${await signedToken(state.claims, options.header)}`;
  const request = new Request(`https://synthetic.example/functions/v1/growth-datahub-ingest${options.query ?? `?action=${action}`}`, {
    method: 'POST', headers: { authorization, 'content-type': 'application/json', ...options.headers }, body: options.rawBody ?? JSON.stringify(body)
  });
  const response = await handler(request);
  const result = await response.json();
  return { status: response.status, result, state, zip, bytes };
}

test('real RS256 + native completed job + original ZIP/report produces only the exact durable source receipt', async () => {
  const state = fixture();
  const result = await invoke(state);
  assert.equal(result.status, 200);
  assert.equal(result.result.accepted, true);
  assert.equal(result.result.quality, 'INDEPENDENT_TECHNICAL_AUDIT_PROVEN');
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].name, 'powerhouse_record_evidence_source_observation_v1');
  const args = state.writes[0].args;
  assert.equal(args.p_source_key, 'technical_seo_audit');
  assert.equal(args.p_dedupe_key, 'technical-seo-audit:1303700955:12345:1');
  assert.equal(args.p_external_event_id, 'github-actions:1303700955:12345:1');
  assert.equal(args.p_observed_at, state.job.completed_at);
  assert.equal(args.p_evidence.artifact.zip_sha256, digest(result.zip));
  assert.equal(args.p_evidence.artifact.report_sha256, digest(result.bytes));
  assert.equal(args.p_evidence.report.issue_counts.WARNING, 4);
  assert.equal(args.p_evidence.production.stable, true);
  assert.equal('consumer_ack' in result.result, false);
});

test('checker source and independently observed production commit may differ without being conflated', async () => {
  const state=fixture(),deployed='b'.repeat(40);
  state.release.commit_ref=deployed;
  state.report.release_sha=deployed;
  state.report.production_identity.expected_sha=deployed;
  state.report.production_identity.observed_shas=[deployed];
  state.report.audit_receipt_context={...state.report.audit_receipt_context,expected_production_sha:deployed,runtime_mode:'control-plane-ancestor',before:clone(state.release),after:clone(state.release)};
  const result=await invoke(state);
  assert.equal(result.status,200);assert.equal(result.result.passed,true);
  assert.equal(state.writes[0].args.p_evidence.report.source_sha,sha);
  assert.equal(state.writes[0].args.p_evidence.report.release_sha,deployed);
});

test('ZIP stored and deflated entries, with and without standard data descriptor, execute the actual parser', async () => {
  for(const method of [0,8])for(const descriptor of [false,true]){
    const state=fixture();const result=await invoke(state,{zipOptions:{method,descriptor}});
    assert.equal(result.status,200,JSON.stringify({method,descriptor,result:result.result}));
    assert.equal(state.writes.length,1);
  }
});

test('every fixed OIDC authority and immutable repository/run binding rejects before an SDK client or write', async () => {
  const changes={iss:'https://synthetic.invalid',aud:'powerhouse-control-plane-v1',sub:`repo:${repo}:ref:refs/heads/main`,repository:'synthetic/other',repository_id:'9',repository_owner_id:'9',
    workflow_ref:`${repo}/.github/workflows/other.yml@refs/heads/main`,workflow_sha:'b'.repeat(40),ref:'refs/heads/feature',event_name:'pull_request',run_id:'22222',run_attempt:'2',sha:'abcd'};
  for(const [field,value]of Object.entries(changes)){
    const state=fixture();state.claims[field]=value;
    const result=await invoke(state);assert.notEqual(result.status,200,field);assert.equal(state.writes.length,0,field);assert.equal(state.clients,0,field);
  }
});

test('real signature verification rejects tampering, unsupported algorithm, missing key and expired or future authority', async () => {
  const now=Math.floor(Date.now()/1000);
  for(const options of [
    {change:state=>{state.claims.exp=now-1;}},
    {change:state=>{state.claims.iat=now+120;}},
    {change:state=>{state.claims.iat=now-700;}},
    {change:state=>{state.claims.nbf=now+120;}},
    {header:{alg:'none'}},{header:{kid:'unknown-key'}},{header:{crit:['synthetic']}},
    {tamper:true}
  ]){
    const state=fixture();options.change?.(state);
    let authorization;
    if(options.tamper){
      const token=await signedToken(state.claims),parts=token.split('.');
      parts[2]=(parts[2][0]==='A'?'B':'A')+parts[2].slice(1);authorization='Bearer '+parts.join('.');
    }
    const result=await invoke(state,{header:options.header,authorization});
    assert.notEqual(result.status,200);assert.equal(state.clients,0);assert.equal(state.writes.length,0);
  }
});

test('audit OIDC cannot select event, outcome or terminal writes; legacy authorization remains separate', async () => {
  for(const forbidden of ['event','outcome','brain_delivery','control_plane_terminal']){
    const state=fixture();const result=await invoke(state,{body:{action:forbidden,run_id:'12345',run_attempt:1,audit_job_id:'45678',artifact_id:null,archive_base64:null}});
    assert.equal(result.status,403);assert.equal(state.clients,0);
  }
  for(const query of ['', '?action=event']){
    const state=fixture();const result=await invoke(state,{query,body:{action:'event',event:{synthetic:true}}});
    assert.equal(result.status,401);assert.equal(state.clients,0);
  }
  const noOidc=fixture();const result=await invoke(noOidc,{authorization:'',headers:{'x-bg-service-token':'synthetic-not-an-oidc-capability'}});
  assert.equal(result.status,401);assert.equal(noOidc.clients,0);
  const duplicate=fixture();const duplicateResult=await invoke(duplicate,{query:`?action=${action}&action=control_plane_terminal`});
  assert.equal(duplicateResult.status,403);assert.equal(duplicate.clients,0);
});

test('native original audit job must be completed, recent and exactly bound to this run, attempt and checkout', async () => {
  const modifications=[
    state=>{state.job.id=45679;},state=>{state.job.run_id=99;},state=>{state.job.run_attempt=2;},
    state=>{state.job.head_sha='b'.repeat(40);},state=>{state.job.head_branch='feature';},state=>{state.job.name='synthetic-lookalike';},
    state=>{state.job.status='in_progress';},state=>{state.job.completed_at=new Date(Date.now()-31*60000).toISOString();},
    state=>{state.job.started_at=new Date(Date.now()-3*3600000).toISOString();},
    state=>{state.job.steps.push(clone(state.job.steps[0]));},state=>{state.job.steps[0].status='in_progress';}
  ];
  for(const modify of modifications){const state=fixture();modify(state);const result=await invoke(state);assert.notEqual(result.status,200);assert.equal(state.clients,0);}
});

test('native artifact ID, digest, source, time, size and expiry must authenticate the supplied ZIP', async () => {
  const modifications=[
    state=>{state.artifact.id=67891;},state=>{state.artifact.name='same-report-different-run';},state=>{state.artifact.expired=true;},
    state=>{state.artifact.workflow_run.id=9;},state=>{state.artifact.workflow_run.repository_id=9;},state=>{state.artifact.workflow_run.head_repository_id=9;},
    state=>{state.artifact.workflow_run.head_sha='b'.repeat(40);},state=>{state.artifact.workflow_run.head_branch='feature';},
    state=>{state.artifact.created_at=new Date(Date.parse(state.job.started_at)-1000).toISOString();},
    state=>{state.artifact.created_at=new Date(Date.parse(state.job.completed_at)+1000).toISOString();},
    state=>{state.artifact.digest='sha256:'+'f'.repeat(64);},state=>{state.artifact.size_in_bytes=1;},
    state=>{state.artifact.size_in_bytes=4*1024*1024+1;}
  ];
  for(const modify of modifications){const state=fixture();modify(state);const result=await invoke(state);assert.notEqual(result.status,200);assert.equal(state.clients,0);}
});

test('native metadata denial, invalid JSON and bounded response failures cannot write or leak upstream payloads', async () => {
  for(const response of [new Response('synthetic-private-upstream',{status:401}),new Response('{'),new Response('x'.repeat(65537))]){
    const state=fixture();state.fetchOverride=url=>url.includes('/actions/jobs/')?response:null;
    const result=await invoke(state);assert.notEqual(result.status,200);assert.equal(state.clients,0);
    assert.equal(JSON.stringify(result.result).includes('synthetic-private'),false);
  }
});

test('only the single exact report entry is accepted; encrypted, duplicate, traversal and unsupported ZIPs never write', async () => {
  for(const zipOptions of [
    {name:'../sitewide-seo-health-report.json'}, {name:'.artifacts/sitewide-seo-health-report.json'}, {name:'sitewide-seo-health-report.json/'},
    {name:'other.json'}, {extraEntry:true}, {flags:1}, {method:12}, {advertisedSize:8*1024*1024+1}
  ]){
    const state=fixture();const result=await invoke(state,{zipOptions});assert.notEqual(result.status,200,JSON.stringify(zipOptions));assert.equal(state.clients,0);
  }
});

test('actual decompression is bounded even when the central directory lies; CRC and local headers are independently checked', async () => {
  const variants=[];
  variants.push(zipFile(Buffer.alloc(8*1024*1024+1,32),{advertisedSize:1024}));
  const valid=zipFile(Buffer.from(JSON.stringify(fixture().report)));
  const crc=Buffer.from(valid);crc.writeUInt32LE(1234,crc.readUInt32LE(crc.length-6)+16);variants.push(crc);
  const local=Buffer.from(valid);local.writeUInt16LE(0,8);variants.push(local);
  variants.push(valid.subarray(0,valid.length-1));
  for(const zip of variants){const state=fixture();const result=await invoke(state,{zip});assert.notEqual(result.status,200);assert.equal(state.clients,0);}
});

test('body and encoding limits apply before parsing or provider metadata reads', async () => {
  const oversized=fixture();let result=await invoke(oversized,{rawBody:'x'.repeat(6*1024*1024+1)});
  assert.equal(result.status,413);assert.equal(oversized.clients,0);assert.equal(oversized.fetches.some(url=>url.includes('/actions/')),false);
  const invalid=fixture();result=await invoke(invalid,{body:{action,run_id:'12345',run_attempt:1,audit_job_id:'45678',artifact_id:'67890',archive_base64:'%%%'}});
  assert.notEqual(result.status,200);assert.equal(invalid.clients,0);
  const lying=fixture();result=await invoke(lying,{headers:{'content-length':String(6*1024*1024+1)}});
  assert.equal(result.status,413);assert.equal(lying.clients,0);
});

test('preview material, wrong version or context and out-of-job report time reject without source writes', async () => {
  const modifications=[
    state=>{state.report.source='http://localhost:4173';},state=>{state.report.production_identity.scope='NON_PRODUCTION';},
    state=>{state.report.version='invented-version';},state=>{state.report.audit_receipt_context.run_attempt=2;},
    state=>{state.report.audit_receipt_context.workflow_sha='b'.repeat(40);},state=>{state.report.audit_receipt_context.repository_id='9';},
    state=>{state.report.checked_at_utc=new Date(Date.parse(state.job.started_at)-1000).toISOString();}
  ];
  for(const modify of modifications){const state=fixture();modify(state);const result=await invoke(state);assert.notEqual(result.status,200);assert.equal(state.clients,0);}
});

test('authentic technical failure, partial coverage, missing counters or failed job is durable red, never fabricated green', async () => {
  const modifications=[
    state=>{state.report.issue_counts.ERROR=1;state.report.pages.with_errors=1;state.report.pages.error_free=1;state.report.on_page_status='TECHNICAL_ERRORS_DETECTED';},
    state=>{state.report.coverage_complete=false;state.report.pages.scanned=1;state.report.pages.missing=['/synthetic-missing'];},
    state=>{state.report.browser_audit.status='FAILED';state.report.browser_audit.failures=['synthetic browser failure'];},
    state=>{state.report.browser_audit.coverage_complete=false;state.report.browser_audit.observed_checks=5;},
    state=>{delete state.report.issue_counts.ERROR;},state=>{delete state.report.pages;},state=>{state.report.pages.duplicates.sitemap=1;},
    state=>{state.report.pages.missing=Array.from({length:80},(_,index)=>'/synthetic-'+index);state.report.coverage_complete=false;},
    state=>{state.report.source_sha='UNKNOWN';},state=>{state.report.release_sha='UNKNOWN';state.report.production_identity.status='UNPROVEN';},
    state=>{state.report.production_identity.observed_shas.push('b'.repeat(40));},
    state=>{state.job.conclusion='failure';state.job.steps[2].conclusion='failure';},state=>{state.job.steps.splice(2,1);}
  ];
  for(const modify of modifications){
    const state=fixture();modify(state);const result=await invoke(state);
    assert.equal(result.status,200,JSON.stringify(result.result));assert.equal(result.result.accepted,true);assert.equal(result.result.passed,false);
    assert.equal(result.result.quality,'MISSING_PASSING_TECHNICAL_AUDIT_PROOF');assert.equal(state.writes.length,1);
    const stored=state.writes[0].args.p_evidence;
    if(state.report.issue_counts.ERROR===undefined)assert.equal(stored.report.issue_counts.ERROR,null);
    if(!state.report.pages)assert.equal(stored.report.pages.expected,null);
    if(state.report.pages?.missing.length===80)assert.equal(stored.report.pages.missing_count,null);
    if(state.job.steps.length<6)assert.equal(stored.audit_job.required_steps.browser_audit,null);
  }
});

test('genuine origin release drift, absence or fetch failure is stored red without relabeling historical production identity', async () => {
  for(const modify of [
    state=>{state.release.commit_ref='b'.repeat(40);},
    state=>{state.release.deploy_id='synthetic-replacement-deploy';},
    state=>{delete state.release.contract;},
    state=>{state.report.audit_receipt_context.before=null;},
    state=>{state.fetchOverride=url=>url.endsWith('/release.json')?new Response('unavailable',{status:503}):null;}
  ]){
    const state=fixture();modify(state);const result=await invoke(state);
    assert.equal(result.status,200);assert.equal(result.result.passed,false);assert.equal(state.writes[0].args.p_evidence.production.stable,false);
    assert.equal(state.writes[0].args.p_evidence.report.release_sha,sha);
    assert.ok(result.result.reason_codes.includes('PRODUCTION_RELEASE_NOT_STABLE'));
  }
});

test('completed original audit without a report stores only independently proven artifact absence as red', async () => {
  const state=fixture();state.artifacts={total_count:0,artifacts:[]};state.job.conclusion='failure';state.job.steps[2].conclusion='failure';
  const result=await invoke(state,{missing:true});
  assert.equal(result.status,200);assert.equal(result.result.passed,false);assert.deepEqual(result.result.reason_codes,['MISSING_REPORT']);
  const stored=state.writes[0].args.p_evidence;
  assert.equal(stored.report,null);assert.equal(stored.artifact.present,false);assert.equal(stored.provenance.native_artifact_absence_verified,true);
  assert.equal(stored.provenance.native_artifact_verified,false);assert.equal(stored.production.current,null);
});

test('an existing expected artifact, truncated list or wrong supplied ID cannot be downgraded into authenticated absence', async () => {
  const existing=fixture();let result=await invoke(existing,{missing:true});assert.equal(result.status,403);assert.equal(existing.clients,0);
  const truncated=fixture();truncated.artifacts={total_count:1,artifacts:[]};result=await invoke(truncated,{missing:true});assert.equal(result.status,403);assert.equal(truncated.clients,0);
  const overLimit=fixture();overLimit.artifacts={total_count:101,artifacts:[]};result=await invoke(overLimit,{missing:true});assert.equal(result.status,403);assert.equal(overLimit.clients,0);
  const wrong=fixture();wrong.artifact.id=12;result=await invoke(wrong);assert.equal(result.status,403);assert.equal(wrong.clients,0);
});

test('RPC error or mismatching durable readback cannot claim acceptance or a consumer ACK', async () => {
  for(const modify of [state=>{state.rpcError=true;},state=>{state.modifyReadback=row=>{row.evidence.acceptance.passed=false;};},state=>{state.modifyReadback=row=>{row.dedupe_key='wrong-source';};}]){
    const state=fixture();modify(state);const result=await invoke(state);assert.equal(result.status,502);assert.equal(result.result.accepted,false);assert.equal('consumer_ack' in result.result,false);
  }
});

test('same native event and report produces identical immutable evidence despite a refreshed JWT', async () => {
  const state=fixture();let result=await invoke(state);assert.equal(result.status,200);
  const first=clone(state.writes[0].args);
  state.claims.iat+=1;state.claims.exp+=1;
  result=await invoke(state);assert.equal(result.status,200);
  assert.deepEqual(state.writes[1].args,first);
  assert.equal(JSON.stringify(first.p_evidence).includes('"iat"'),false);
});

test('the actual source SDK transport has a body bound and refuses redirects without altering the legacy transport', async () => {
  const state=fixture();assert.equal((await invoke(state)).status,200);
  globalThis.fetch=async (_input,init)=>{
    assert.equal(init.redirect,'error');assert.ok(init.signal instanceof AbortSignal);
    return new Response('x'.repeat(128*1024+1));
  };
  await assert.rejects(()=>state.serviceFetch('https://synthetic.example/rest/v1/'),error=>error.code==='SOURCE_RESPONSE_LIMIT');
});

const workflowSource=await readFile(new URL('../.github/workflows/canonical-brand-shell-live-readback.yml',import.meta.url),'utf8');
function workflowNodeStep(name){
  const marker=`      - name: ${name}\n`;
  assert.equal(workflowSource.split(marker).length,2);
  const step=workflowSource.split(marker)[1].split('\n      - ')[0];
  const block=step.split("          node --input-type=module <<'NODE'\n")[1]?.split('\n          NODE')[0];
  assert.ok(block,`actual workflow Node body: ${name}`);
  return block.split('\n').map(line=>line.slice(10)).join('\n');
}
const workflowPrelude=String.raw`
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fixture=JSON.parse(readFileSync(process.env.SEO_SYNTHETIC_FIXTURE,'utf8'));
globalThis.fetch=async (input,init={})=>{
  const url=String(input),headers=new Headers(init.headers);
  if(url==='https://www.bedrijfsgeheugen.nl/release.json'){
    assert.equal(headers.get('authorization'),null);
    return Response.json(fixture.release);
  }
  if(url.includes('/actions/runs/12345/attempts/1/jobs?')){
    assert.equal(headers.get('authorization'),'Bearer synthetic-github-token');
    return Response.json({total_count:1,jobs:[fixture.job]});
  }
  if(url.endsWith('/actions/artifacts/67890/zip')){
    assert.equal(headers.get('authorization'),'Bearer synthetic-github-token');
    assert.equal(init.redirect,'manual');
    return new Response(null,{status:302,headers:{location:'https://synthetic-artifact.example/blob'}});
  }
  if(url==='https://synthetic-artifact.example/blob'){
    assert.equal(headers.get('authorization'),null);
    if(fixture.privateFetchError)throw new Error(fixture.privateFetchError);
    return new Response(Buffer.from(fixture.zip,'base64'));
  }
  if(url.startsWith('https://synthetic-oidc.example/token?')){
    assert.equal(new URL(url).searchParams.get('audience'),'bedrijfsgeheugen-canonical-technical-seo-audit-v1');
    assert.equal(headers.get('authorization'),'Bearer synthetic-oidc-request-token');
    return Response.json({value:'synthetic-signed-oidc-token'});
  }
  if(url.endsWith('/growth-datahub-ingest?action=technical_seo_audit_receipt_v1')){
    assert.equal(headers.get('authorization'),'Bearer synthetic-signed-oidc-token');
    const body=JSON.parse(init.body);
    assert.equal(body.action,'technical_seo_audit_receipt_v1');
    assert.equal(body.run_id,'12345');assert.equal(body.run_attempt,1);assert.equal(body.audit_job_id,'45678');
    assert.equal(body.artifact_id,fixture.missing?null:'67890');
    assert.equal(body.archive_base64,fixture.missing?null:fixture.zip);
    writeFileSync('synthetic-request.json',JSON.stringify(body));
    if(fixture.privateResponse)return new Response(fixture.privateResponse);
    return Response.json({accepted:true,durable_source_receipt:true,source_key:'technical_seo_audit',dedupe_key:'technical-seo-audit:1303700955:12345:1',observed_at:fixture.job.completed_at,
      passed:fixture.passed,quality:fixture.privateReceiptValue||(fixture.passed?'INDEPENDENT_TECHNICAL_AUDIT_PROVEN':'MISSING_PASSING_TECHNICAL_AUDIT_PROOF'),report_sha256:fixture.missing?null:'c'.repeat(64)});
  }
  throw new Error('UNEXPECTED_SYNTHETIC_FETCH');
};
`;
async function runWorkflowStep(name,state,{missing=false,passed=true,prepare}={}){
  const directory=await mkdtemp(join(tmpdir(),'original-seo-receipt-'));
  try{
    await mkdir(join(directory,'.artifacts'));
    const fixturePath=join(directory,'synthetic-fixture.json'),preludePath=join(directory,'synthetic-prelude.mjs');
    await writeFile(fixturePath,JSON.stringify({release:state.release,job:state.job,zip:zipFile(Buffer.from(JSON.stringify(state.report))).toString('base64'),missing,passed,
      privateResponse:state.privateResponse,privateFetchError:state.privateFetchError,privateReceiptValue:state.privateReceiptValue}));
    await writeFile(preludePath,workflowPrelude);
    await prepare?.(directory);
    const result=spawnSync(process.execPath,['--import',preludePath,'--input-type=module'],{cwd:directory,input:workflowNodeStep(name),encoding:'utf8',timeout:6000,maxBuffer:32768,
      env:{PATH:process.env.PATH,SEO_SYNTHETIC_FIXTURE:fixturePath,GITHUB_REPOSITORY:repo,GITHUB_REPOSITORY_ID:'1303700955',GITHUB_RUN_ID:'12345',GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:sha,GITHUB_REF:'refs/heads/main',
        AUDITED_PRODUCTION_SHA:sha,AUDITED_RUNTIME_MODE:'exact-head',GH_TOKEN:'synthetic-github-token',REPORT_ARTIFACT_ID:missing?'':'67890',
        ACTIONS_ID_TOKEN_REQUEST_URL:'https://synthetic-oidc.example/token',ACTIONS_ID_TOKEN_REQUEST_TOKEN:'synthetic-oidc-request-token'}});
    let report=null,request=null,before=null;
    try{report=JSON.parse(await readFile(join(directory,'.artifacts/sitewide-seo-health-report.json'),'utf8'));}catch{}
    try{request=JSON.parse(await readFile(join(directory,'synthetic-request.json'),'utf8'));}catch{}
    try{before=JSON.parse(await readFile(join(directory,'.artifacts/technical-seo-production-before.json'),'utf8'));}catch{}
    return {...result,report,request,before};
  }finally{await rm(directory,{recursive:true,force:true});}
}

test('actual workflow context steps preserve report measurements and do not invent a missing report', async () => {
  const state=fixture();
  let result=await runWorkflowStep('Capture audited production release before browser',state);
  assert.equal(result.status,0,result.stderr);assert.deepEqual(result.before,state.release);
  result=await runWorkflowStep('Capture original technical audit receipt context',state,{prepare:async directory=>{
    const report=clone(state.report);delete report.audit_receipt_context;
    await writeFile(join(directory,'.artifacts/sitewide-seo-health-report.json'),JSON.stringify(report));
    await writeFile(join(directory,'.artifacts/technical-seo-production-before.json'),JSON.stringify(state.release));
  }});
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(result.report,state.report);
  result=await runWorkflowStep('Capture original technical audit receipt context',state);
  assert.equal(result.status,0,result.stderr);assert.equal(result.report,null);
});

test('actual receipt workflow sends exact original ZIP and no GitHub token to blob/ingest; durable red remains failed', async () => {
  const state=fixture();
  let result=await runWorkflowStep('Record original technical audit source receipt',state);
  assert.equal(result.status,0,result.stderr);assert.ok(result.request.archive_base64);
  assert.equal(result.stdout.includes('synthetic-github-token'),false);assert.equal(result.stdout.includes('synthetic-signed-oidc-token'),false);
  result=await runWorkflowStep('Record original technical audit source receipt',state,{missing:true,passed:false});
  assert.notEqual(result.status,0);assert.equal(result.request.artifact_id,null);assert.equal(result.request.archive_base64,null);
  assert.ok(result.stderr.includes('TECHNICAL_AUDIT_REMAINS_RED'));
});

test('actual workflow exceptions do not print response fragments, report contents or signed download locations', async () => {
  const canary='SYNTHETIC_PRIVATE_CANARY_DO_NOT_LOG';
  for(const field of ['privateResponse','privateFetchError']){
    const state=fixture();state[field]=canary;
    const result=await runWorkflowStep('Record original technical audit source receipt',state);
    assert.notEqual(result.status,0);assert.ok(result.stderr.includes('AUDIT_RECEIPT_TRANSPORT_FAILED'));
    assert.equal((result.stdout+result.stderr).includes(canary),false);
  }
  const unexpected=fixture();unexpected.privateReceiptValue=canary;
  const rejected=await runWorkflowStep('Record original technical audit source receipt',unexpected);
  assert.notEqual(rejected.status,0);assert.ok(rejected.stderr.includes('DURABLE_AUDIT_SOURCE_RECEIPT_UNPROVEN'));
  assert.equal((rejected.stdout+rejected.stderr).includes(canary),false);
  const result=await runWorkflowStep('Capture original technical audit receipt context',fixture(),{prepare:directory=>
    writeFile(join(directory,'.artifacts/sitewide-seo-health-report.json'),canary)});
  assert.notEqual(result.status,0);assert.ok(result.stderr.includes('AUDIT_REPORT_CONTEXT_CAPTURE_FAILED'));
  assert.equal((result.stdout+result.stderr).includes(canary),false);
});
