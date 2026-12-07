import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { auditSeoPage, summarizeSeoAudit, attachBrowserAuditEvidence, readAuditSourceSha } from '../tools/site-shell/seo-health-score.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const workflow=readFileSync(new URL('../.github/workflows/canonical-brand-shell-live-readback.yml',import.meta.url),'utf8');
const checkerSha='1'.repeat(40),productionSha='2'.repeat(40),otherSha='3'.repeat(40);

// Execute the shell body actually used by Actions, including its inline Node
// program and the original deployment-path policy. Only external I/O is stubbed.
function workflowRun(name){
  const lines=workflow.split('\n');
  const start=lines.findIndex(line=>line.trim()===`name: ${name}`||line.trim()===`- name: ${name}`);
  assert.notEqual(start,-1,`Missing original workflow step: ${name}`);
  const next=lines.findIndex((line,index)=>index>start&&/^      - /.test(line));
  const step=lines.slice(start,next<0?undefined:next);
  const run=step.findIndex(line=>line==='        run: |');
  assert.notEqual(run,-1,'Original step must expose its actual shell body');
  return step.slice(run+1).map(line=>line.slice(10)).join('\n');
}

function resolveRuntime({paths='',observed=productionSha,ancestor=true,commitExists=true,diffExit=0}={}){
  const directory=mkdtempSync(join(tmpdir(),'canonical-seo-identity-'));
  try{
    writeFileSync(join(directory,'curl'),'#!/bin/sh\nprintf \'%s\' "$AUDIT_TEST_RELEASE"\n',{mode:0o700});
    writeFileSync(join(directory,'git'),`#!/bin/sh
case "$1" in
  fetch) exit 0 ;;
  cat-file) test "$AUDIT_TEST_COMMIT_EXISTS" = true ;;
  merge-base) test "$AUDIT_TEST_ANCESTOR" = true ;;
  diff) printf '%s' "$AUDIT_TEST_PATHS"; exit "$AUDIT_TEST_DIFF_EXIT" ;;
  *) echo "Unexpected Git call: $1" >&2; exit 97 ;;
esac
`,{mode:0o700});
    const output=join(directory,'outputs');
    writeFileSync(output,'');
    const execution=spawnSync('bash',['-c',workflowRun('Resolve runtime-applicable production commit')],{
      cwd:root,encoding:'utf8',timeout:10000,
      env:{...process.env,PATH:`${directory}:${process.env.PATH}`,HEAD_COMMIT:checkerSha,GITHUB_OUTPUT:output,
        AUDIT_TEST_RELEASE:JSON.stringify({commit_ref:observed}),AUDIT_TEST_PATHS:paths,
        AUDIT_TEST_ANCESTOR:String(ancestor),AUDIT_TEST_COMMIT_EXISTS:String(commitExists),AUDIT_TEST_DIFF_EXIT:String(diffExit)}
    });
    assert.ifError(execution.error);
    return{...execution,outputs:Object.fromEntries(readFileSync(output,'utf8').trim().split('\n').filter(Boolean).map(line=>line.split('=')))};
  }finally{rmSync(directory,{recursive:true,force:true});}
}

for(const newline of ['\n','\r\n'])test(`actual workflow accepts a complete governance-only delta (${JSON.stringify(newline)})`,()=>{
  const result=resolveRuntime({paths:['docs/example.md','brain/learning/example.json','tests/example.test.mjs'].join(newline)+newline});
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.outputs.accepted_runtime_commit,productionSha);
  assert.equal(result.outputs.runtime_mode,'control-plane-ancestor');
});

for(const runtimePath of ['blog/example/index.html','netlify/functions/example.mjs','tools/ci/netlify-build-entry.mjs'])
  for(const newline of ['\n','\r\n'])test(`actual workflow rejects governance-first mixed delta: ${runtimePath} (${JSON.stringify(newline)})`,()=>{
    const result=resolveRuntime({paths:['docs/example.md',runtimePath].join(newline)+newline});
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.outputs.accepted_runtime_commit,checkerSha);
    assert.equal(result.outputs.runtime_mode,'exact-head');
  });

test('actual workflow requires a full known ancestor and never accepts a failed path read',()=>{
  for(const options of [{observed:''},{observed:productionSha.slice(0,12)},{ancestor:false},{commitExists:false}]){
    const result=resolveRuntime({...options,paths:'docs/example.md\n'});
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.outputs.accepted_runtime_commit,checkerSha);
    assert.equal(result.outputs.runtime_mode,'exact-head');
  }
  const failed=resolveRuntime({paths:'docs/example.md\n',diffExit:9});
  assert.notEqual(failed.status,0,'A failed/truncated Git delta cannot authorize the live ancestor');
  assert.equal(failed.outputs.accepted_runtime_commit,undefined);
});

test('audit source is the actual checkout even when the reusable workflow trigger SHA differs',()=>{
  const directory=mkdtempSync(join(tmpdir(),'canonical-seo-checkout-'));
  try{
    for(const args of [['init'],['-c','user.name=Synthetic audit fixture','-c','user.email=audit@example.invalid',
      '-c','commit.gpgsign=false','commit','--allow-empty','-m','Synthetic checkout identity']]){
      const result=spawnSync('git',args,{cwd:directory,encoding:'utf8',timeout:10000});
      assert.equal(result.status,0,result.stderr);
    }
    const checkout=spawnSync('git',['rev-parse','HEAD'],{cwd:directory,encoding:'utf8'}).stdout.trim();
    assert.notEqual(checkout,checkerSha);
    const moduleUrl=new URL('../tools/site-shell/seo-health-score.mjs',import.meta.url).href;
    const result=spawnSync(process.execPath,['--input-type=module','-e',
      'const {readAuditSourceSha}=await import(process.argv[1]); process.stdout.write(readAuditSourceSha(process.argv[2]));',
      moduleUrl,directory],{encoding:'utf8',env:{...process.env,GITHUB_SHA:checkerSha,COMMIT_REF:otherSha},timeout:10000});
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stdout,checkout);
    rmSync(join(directory,'.git'),{recursive:true,force:true});
    assert.equal(readAuditSourceSha(directory),'UNKNOWN');
  }finally{rmSync(directory,{recursive:true,force:true});}
});

function withSourceIdentityFixture(callback,{commit=true}={}){
  const directory=mkdtempSync(join(tmpdir(),'canonical-seo-private-source-'));
  const environment={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(directory,'isolated-global-config'),
    GIT_CONFIG_COUNT:'0',GIT_CONFIG_PARAMETERS:'',GIT_TEST_ASSUME_DIFFERENT_OWNER:'0',
    GITHUB_ACTIONS:'true',GITHUB_WORKSPACE:directory,GITHUB_SHA:checkerSha,COMMIT_REF:otherSha};
  try{
    const commands=[['init']];
    if(commit)commands.push(['-c','user.name=Synthetic audit fixture','-c','user.email=audit@example.invalid',
      '-c','commit.gpgsign=false','commit','--allow-empty','-m','Synthetic checkout identity']);
    for(const args of commands){
      const result=spawnSync('git',args,{cwd:directory,encoding:'utf8',env:environment,timeout:10000});
      assert.equal(result.status,0,result.stderr);
    }
    const checkout=commit?spawnSync('git',['rev-parse','HEAD'],{cwd:directory,encoding:'utf8',env:environment}).stdout.trim():null;
    const config=readFileSync(join(directory,'.git','config'),'utf8');
    callback({directory,environment,checkout,config});
  }finally{rmSync(directory,{recursive:true,force:true});}
}

function readSourceIdentityInChild(directory,environment,expectedSha='UNKNOWN'){
  const moduleUrl=new URL('../tools/site-shell/seo-health-score.mjs',import.meta.url).href;
  const result=spawnSync(process.execPath,['--input-type=module','-e',
    'const {readAuditSourceSha}=await import(process.argv[1]); const {pathToFileURL}=await import("node:url"); process.stdout.write(readAuditSourceSha(pathToFileURL(process.argv[2])));',
    moduleUrl,directory],{encoding:'utf8',env:environment,timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout,expectedSha);
  assert.ok(!result.stderr.includes(directory),'Diagnostic must not disclose a workspace path');
  assert.ok(!result.stderr.includes('fatal:'),'Diagnostic must not copy raw Git stderr');
  const lines=result.stderr.trim().split('\n');
  assert.equal(lines.length,1,'One bounded source identity diagnostic is expected');
  assert.ok(lines[0].startsWith('AUDIT_SOURCE_IDENTITY '),result.stderr);
  const diagnostic=JSON.parse(lines[0].slice('AUDIT_SOURCE_IDENTITY '.length));
  assert.deepEqual(Object.keys(diagnostic).sort(),['reason','scoped_retry','status']);
  return{sha:result.stdout,diagnostic};
}

test('source identity recovers the exact Actions workspace after a real Git ownership denial only',()=>{
  withSourceIdentityFixture(({directory,environment,checkout,config})=>{
    // Git's own ownership regression switch exercises its real refusal path.
    // https://github.com/git/git/blob/v2.43.0/t/t0033-safe-directory.sh
    const deniedEnv={...environment,GIT_TEST_ASSUME_DIFFERENT_OWNER:'1'};
    const denied=spawnSync('git',['rev-parse','--verify','HEAD'],{cwd:directory,encoding:'utf8',env:deniedEnv});
    assert.equal(denied.status,128);
    assert.match(denied.stderr,/detected dubious ownership/);
    const result=readSourceIdentityInChild(directory,deniedEnv,checkout);
    assert.equal(result.sha,checkout);
    assert.notEqual(result.sha,checkerSha);
    assert.deepEqual(result.diagnostic,{status:'RECOVERED',reason:'EXACT_WORKSPACE_GIT_OWNERSHIP',scoped_retry:true});
    assert.equal(readFileSync(join(directory,'.git','config'),'utf8'),config);
    assert.throws(()=>readFileSync(environment.GIT_CONFIG_GLOBAL),{code:'ENOENT'});
  });
});

test('source identity refuses ownership recovery for a mismatching workspace or outside Actions',()=>{
  withSourceIdentityFixture(({directory,environment,config})=>{
    for(const overrides of [{GITHUB_WORKSPACE:tmpdir()},{GITHUB_ACTIONS:'false'}]){
      const result=readSourceIdentityInChild(directory,{...environment,GIT_TEST_ASSUME_DIFFERENT_OWNER:'1',...overrides});
      assert.equal(result.sha,'UNKNOWN');
      assert.deepEqual(result.diagnostic,{status:'UNKNOWN',reason:'GIT_OWNERSHIP_DENIED',scoped_retry:false});
    }
    assert.equal(readFileSync(join(directory,'.git','config'),'utf8'),config);
    assert.throws(()=>readFileSync(environment.GIT_CONFIG_GLOBAL),{code:'ENOENT'});
  });
});

test('source identity never retries another Git error or uses a trigger SHA as source',()=>{
  withSourceIdentityFixture(({directory,environment,config})=>{
    const denied=spawnSync('git',['rev-parse','--verify','HEAD'],{cwd:directory,encoding:'utf8',env:environment});
    assert.notEqual(denied.status,0);
    assert.doesNotMatch(denied.stderr,/detected dubious ownership/);
    const result=readSourceIdentityInChild(directory,environment);
    assert.equal(result.sha,'UNKNOWN');
    assert.deepEqual(result.diagnostic,{status:'UNKNOWN',reason:'GIT_READ_FAILED',scoped_retry:false});
    assert.equal(readFileSync(join(directory,'.git','config'),'utf8'),config);
  },{commit:false});
});

test('source identity reports a missing repository without raw stderr, paths or an environment SHA fallback',()=>{
  withSourceIdentityFixture(({directory,environment})=>{
    rmSync(join(directory,'.git'),{recursive:true,force:true});
    const result=readSourceIdentityInChild(directory,environment);
    assert.equal(result.sha,'UNKNOWN');
    assert.deepEqual(result.diagnostic,{status:'UNKNOWN',reason:'GIT_REPOSITORY_MISSING',scoped_retry:false});
  });
});

test('original production upload retains only the actual hidden-directory SEO report after failure',()=>{
  const start=workflow.indexOf('      - name: Retain original production technical SEO report\n');
  assert.notEqual(start,-1);
  const next=workflow.indexOf('\n      - ',start+1);
  const step=workflow.slice(start,next<0?undefined:next);
  const fields=Object.fromEntries(step.split('\n').slice(1).map(line=>line.trim()).filter(line=>line.includes(': '))
    .map(line=>[line.slice(0,line.indexOf(':')),line.slice(line.indexOf(':')+2)]));
  assert.equal(fields.if,'always()');
  assert.equal(fields.uses,'actions/upload-artifact@v4');
  assert.equal(fields.path,'.artifacts/sitewide-seo-health-report.json');
  assert.equal(fields['include-hidden-files'],'true');
});

const sitemapRoutes=['/example','/en/example'];
const viewports=['phone','tablet','desktop'];
function onPageReport(){
  const pages=sitemapRoutes.map((route,index)=>auditSeoPage({route,sitemapRoutes,snapshot:{
    title:`Synthetic public page ${index} with a unique descriptive title`,
    description:`Synthetic public page ${index} explains a distinct example in sufficient detail for the existing deterministic metadata audit.`,
    canonical:`https://www.bedrijfsgeheugen.nl${route}`,htmlLang:index?'en':'nl',hasViewport:true,h1Count:1,
    imageCount:0,imagesMissingAlt:0,imagesMissingDimensions:0,invalidJsonLd:0,stylesheetCount:1,hreflangCount:0,hreflang:[]
  }}));
  return summarizeSeoAudit({pages,sitemapRoutes,source:'https://www.bedrijfsgeheugen.nl'});
}
function observations(){return sitemapRoutes.flatMap(route=>viewports.map(viewport=>({route,viewport,releaseSha:productionSha})));}
function report(overrides={}){
  return attachBrowserAuditEvidence(onPageReport(),{sitemapRoutes,viewports,observations:observations(),failures:[],
    sourceSha:checkerSha,expectedProductionSha:productionSha,isCanonicalProduction:true,...overrides});
}

test('checker source remains distinct from production observed across the whole browser sweep',()=>{
  const result=report();
  assert.equal(result.source_sha,checkerSha);
  assert.equal(result.release_sha,productionSha);
  assert.equal(result.production_identity.status,'MATCHED');
  assert.equal(result.browser_audit.coverage_complete,true);
  assert.equal(result.browser_audit.status,'PASSED');
  assert.equal(result.status,'NO_ERRORS_IN_IMPLEMENTED_RULES');
  assert.equal(result.external_data.gsc_clicks,'NOT_MEASURED');
  assert.ok(result.limits.includes('No independent provider/consumer ACK from this browser report'));
});

test('complete desktop SEO coverage cannot hide a failed mobile navigation',()=>{
  const failure='/example phone: page.goto: Timeout 8000ms exceeded';
  const result=report({observations:observations().slice(1),failures:[failure]});
  assert.equal(result.coverage_complete,true);
  assert.equal(result.health_score_percent,100);
  assert.equal(result.on_page_status,'NO_ERRORS_IN_IMPLEMENTED_RULES');
  assert.equal(result.status,'BROWSER_AUDIT_FAILED');
  assert.equal(result.browser_audit.status,'FAILED');
  assert.deepEqual(result.browser_audit.missing,[{route:'/example',viewport:'phone'}]);
  assert.ok(result.browser_audit.failures.includes(failure));
  assert.equal(result.release_sha,'UNKNOWN');
  assert.equal(result.production_identity.status,'UNPROVEN');
});

for(const marker of [otherSha,'',productionSha.slice(0,12)])test(`mixed, missing or partial DOM marker fails closed: ${marker||'missing'}`,()=>{
  const rows=observations();rows[0].releaseSha=marker;
  const result=report({observations:rows});
  assert.equal(result.production_identity.status,'UNPROVEN');
  assert.equal(result.release_sha,'UNKNOWN');
  assert.equal(result.status,'BROWSER_AUDIT_FAILED');
  assert.ok(result.browser_audit.failures.includes('PRODUCTION_IDENTITY_UNPROVEN'));
});

test('expected SHA alone, wrong SHA, duplicate observations and absent checker source cannot yield proof',()=>{
  for(const overrides of [{observations:[]},{expectedProductionSha:otherSha},{expectedProductionSha:''},
    {observations:observations().map((row,index)=>index===0?observations()[1]:row)},{sourceSha:''}]){
    const result=report(overrides);
    assert.equal(result.browser_audit.status,'FAILED');
    assert.equal(result.status,'BROWSER_AUDIT_FAILED');
  }
});

test('preview diagnostics retain checker identity without claiming production identity',()=>{
  const result=report({isCanonicalProduction:false,observations:observations().map(row=>({...row,releaseSha:''}))});
  assert.equal(result.source_sha,checkerSha);
  assert.equal(result.release_sha,'UNKNOWN');
  assert.equal(result.production_identity.status,'NOT_APPLICABLE');
  assert.equal(result.production_identity.expected_sha,null);
  assert.equal(result.browser_audit.status,'PASSED');
});
