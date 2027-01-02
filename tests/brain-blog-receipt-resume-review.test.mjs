import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileMergedDailyBlog} from '../tools/content-growth/reconcile-merged-blog-live.mjs';
const date='2027-01-02',slug='wat-verandert-er-in-mobiliteit-zo-bepaal-je-de-gevolgen-voor-je-bedrij';
const canonical='https://www.bedrijfsgeheugen.nl/blog/'+slug+'/';
const deploy='6b38b3bd88fcf627c5cf2a23';
const sha='a'.repeat(40),releaseSha='b'.repeat(40);
const time='2027-01-02T11:59:31.317Z';
const args={date,gitHubToken:'isolated-fixture',supabaseKey:'isolated-fixture',now:new Date(time)};
function fixture({interrupt='channel',existing=false,conflict=false,missing=false,incomplete=false,finalWrong=false}={}){
 let pub={status:existing?'LIVE_PROVEN':'APPROVED',slug,content_id:'blog:'+slug,canonical_url:canonical,external_id:existing&&!incomplete?deploy:null,live_proven_at:existing&&!incomplete?time:null};
 let channel={run_date:date,channel:'blog',decision:'publish',state:conflict?'published':'content_ready',delivery_ref:conflict?'another-deploy':null};
 let publicationWrites=0,channelAttempts=0,channelWrites=0;let interrupted=false;const calls=[];
 const response=(x,status=200)=>({ok:status===200,status,headers:{get:()=>typeof x==='string'?'text/html':'application/json'},json:async()=>structuredClone(x),text:async()=>x});
 const fetcher=async(url,opts={})=>{
  const u=new URL(url); calls.push({url,method:opts.method||'GET'});
  if(u.hostname==='api.github.com')return response(u.pathname.includes('/compare/')?{status:'ahead'}:[{number:6806,head:{ref:'automation/powerhouse-blog-'+date},base:{ref:'main'},merged_at:time,merge_commit_sha:sha}]);
  if(u.pathname==='/release.json')return response({context:'production',production_authority:'BG169',commit_ref:releaseSha,deploy_id:deploy});
  if(u.pathname==='/blog/'+slug+'/')return response('<!doctype html><html><head><link rel="canonical" href="'+canonical+'"></head><body><article data-content-id="blog:'+slug+'"><h1>Isolated fixture</h1></article></body></html>');
  if(u.pathname.endsWith('/content_publication_obligations'))return response([{...pub,...(finalWrong&&channelWrites?{external_id:'wrong-final-id'}:{})}]);
  if(u.pathname.endsWith('/powerhouse_channel_decisions'))return response(missing?[]:[channel]);
  if(u.pathname.endsWith('/rpc/record_content_publication_state')){
   publicationWrites++;pub={...pub,status:'LIVE_PROVEN',external_id:deploy,live_proven_at:time};
   if(interrupt==='publication'&&!interrupted){interrupted=true;return response({},503)}
   return response(pub);
  }
  if(u.pathname.endsWith('/rpc/powerhouse_reconcile_terminal_publication_state')){
   channelAttempts++;
   if(interrupt==='channel'&&!interrupted){interrupted=true;return response({},503)}
   if(interrupt==='after-channel'&&!interrupted){interrupted=true;channelWrites++;channel={...channel,state:'published',delivery_ref:deploy};return response({},503)}
   if(!channel.delivery_ref&&pub.status==='LIVE_PROVEN'){channelWrites++;channel={...channel,state:'published',delivery_ref:deploy};}
   return response({run_date:date,live_proven_reconciled:channelWrites});
  }
  throw Error('UNMOCKED_NETWORK:'+url);
 };
 return {fetcher,read:()=>({pub,channel,publicationWrites,channelAttempts,channelWrites,calls})};
}
for(const interrupt of ['publication','channel','after-channel'])test('resume after '+interrupt+' interruption without a second publication or channel side effect',async()=>{
 const t=fixture({interrupt});await assert.rejects(reconcileMergedDailyBlog({...args,fetcher:t.fetcher}),/BLOG_PROOF_PROVIDER_/);
 assert.equal(t.read().pub.status,'LIVE_PROVEN'); assert.equal(t.read().publicationWrites,1);
 await reconcileMergedDailyBlog({...args,fetcher:t.fetcher});
 assert.equal(t.read().channel.delivery_ref,deploy,'the original receiving channel must acknowledge the persisted publication');
 assert.equal(t.read().publicationWrites,1);assert.equal(t.read().channelWrites,1);
 const attempts=t.read().channelAttempts;await reconcileMergedDailyBlog({...args,fetcher:t.fetcher});
 assert.equal(t.read().publicationWrites,1);assert.equal(t.read().channelAttempts,attempts);assert.equal(t.read().channelWrites,1);
});
test('terminal publication with a conflicting channel receipt fails closed without mutation',async()=>{const t=fixture({existing:true,conflict:true,interrupt:null});await assert.rejects(reconcileMergedDailyBlog({...args,fetcher:t.fetcher}),/BLOG_PROOF_CHANNEL_/);assert.equal(t.read().publicationWrites,0);assert.equal(t.read().channelAttempts,0)});
test('terminal publication without named receiving channel row cannot be claimed complete',async()=>{const t=fixture({existing:true,missing:true,interrupt:null});await assert.rejects(reconcileMergedDailyBlog({...args,fetcher:t.fetcher}),/BLOG_PROOF_CHANNEL_/);assert.equal(t.read().channelAttempts,0)});
test('terminal source without immutable provider ID is not a new successful receipt',async()=>{const t=fixture({existing:true,incomplete:true,interrupt:null});await assert.rejects(reconcileMergedDailyBlog({...args,fetcher:t.fetcher}),/BLOG_PROOF_TERMINAL_/);assert.equal(t.read().channelAttempts,0)});
test('final source readback mismatch cannot be reported as completed',async()=>{const t=fixture({existing:true,finalWrong:true,interrupt:null});await assert.rejects(reconcileMergedDailyBlog({...args,fetcher:t.fetcher}),/BLOG_PROOF_DATABASE_READBACK_FAILED/);assert.equal(t.read().publicationWrites,0)});
