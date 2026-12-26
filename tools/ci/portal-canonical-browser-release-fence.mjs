// CI-only, fail-closed fence. Do not infer canonical production identity
// from DNS or a matching HTML marker. Compare TWO live provider manifests.
const CANONICAL='https://www.bedrijfsgeheugen.nl';
const SHA=/^[0-9a-f]{40}$/;
const DEPLOY=/^[0-9a-f]{24}$/;


/**
 * Read CURRENT live Netlify identity without creating a second deployment client
 * or widening secret access to the original read-only innovation workflow.
 * Two independently fetched release manifests must match the exact same
 * SHA + immutable deploy ID. The caller must STILL verify GitHub merge ancestry.
 * This proves only that code is served, never customer impact or Brain completion.
 */
export async function readCanonicalProductionReleaseIdentity({fetchImpl=globalThis.fetch}={}){
 if(typeof fetchImpl!=='function') throw Error('INNOVATION_PUBLIC_RELEASE_FETCH_INVALID');
 let response;
 try{
  response=await fetchImpl(CANONICAL+'/release.json?innovation_release_readback=1',{
   headers:{'cache-control':'no-cache',accept:'application/json'},
   cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)
  });
 }catch{return null;}
 if(!response?.ok||response.status!==200||
    (response.url&&!response.url.startsWith(CANONICAL+'/release.json?')))return null;
 let release;
 try{release=await response.json();}catch{return null;}
 const commit=release?.commit_ref,deployId=release?.deploy_id;
 if(release?.contract!=='BRAIN-DELIVERY-v2'||release.context!=='production'||
    !SHA.test(String(commit??''))||!DEPLOY.test(String(deployId??'')))return null;
 try{
  await verifyPortalCanonicalBrowserRelease({
   immutableUrl:'https://'+deployId+'--bedrijfsgeheugen.netlify.app',
   expectedSha:commit,expectedDeployId:deployId,fetchImpl
  });
 }catch{return null;}
 return Object.freeze({state:'ready',context:'production',commit_ref:commit,
  id:deployId,manifest_source:'CANONICAL_AND_IMMUTABLE_HTTP_RELEASE_MANIFESTS',
  independent_release_manifests:2});
}

// Retries only when no response arrived at all. Any HTTP answer, a 403 included, is final evidence.
async function fetchWithConnectionRetry(request,{connectionRetries,retryDelayMs}){
 for(let attempt=0;;attempt++){
  try{return await request();}
  catch(error){
   if(attempt>=connectionRetries)throw error;
   console.log('PORTAL_RELEASE_FENCE_CONNECTION_RETRY',attempt+1,String(error?.cause?.code||error?.name||'unknown'));
   await new Promise(done=>setTimeout(done,retryDelayMs));
  }
 }
}

export async function verifyPortalCanonicalBrowserRelease({
 immutableUrl,expectedSha,expectedDeployId,fetchImpl=globalThis.fetch,connectionRetries=0,retryDelayMs=0
}={}){
 const immutable='https://'+expectedDeployId+'--bedrijfsgeheugen.netlify.app';
 if(!SHA.test(String(expectedSha||''))||!DEPLOY.test(String(expectedDeployId||''))||
   immutableUrl!==immutable)
   throw Error('PORTAL_BROWSER_RELEASE_IDENTITY_INPUT_INVALID');
 async function read(base){
   const url=base+'/release.json?browser_release_fence='+expectedSha;
   const res=await fetchWithConnectionRetry(()=>fetchImpl(url,{headers:{'cache-control':'no-cache',accept:'application/json'},
     signal:AbortSignal.timeout(15000),cache:'no-store'}),{connectionRetries,retryDelayMs});
   if(!res?.ok||res.status!==200)
     throw Error('PORTAL_BROWSER_RELEASE_MANIFEST_NOT_HTTP_200');
   const body=await res.json();
   if(!body||body.contract!=='BRAIN-DELIVERY-v2'||body.context!=='production'||
      body.commit_ref!==expectedSha||body.deploy_id!==expectedDeployId)
     throw Error('PORTAL_BROWSER_RELEASE_SHA_OR_DEPLOY_MISMATCH');
 }
 await read(immutable);
 await read(CANONICAL);
 return Object.freeze({browserUrl:CANONICAL,sha:expectedSha,deployId:expectedDeployId,independentManifests:2});
}
if(process.argv.includes('--verify')){
 try{
  const result=await verifyPortalCanonicalBrowserRelease({
   immutableUrl:process.env.PORTAL_READBACK_URL,
   expectedSha:process.env.PORTAL_EXPECTED_SHA,
   expectedDeployId:process.env.NETLIFY_DEPLOY_ID,
   connectionRetries:2,retryDelayMs:5000
  });
  console.log('PORTAL_CANONICAL_BROWSER_RELEASE_PINNED',JSON.stringify(result));
 }catch(error){
  console.error('PORTAL_CANONICAL_BROWSER_RELEASE_UNVERIFIED',error.message,String(error?.cause?.code||''));
  process.exitCode=1;
 }
}
