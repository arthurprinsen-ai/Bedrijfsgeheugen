// Composition of the existing reviewed-union and CAS boundaries. The production
// entrypoint remains denied until an independently authorized provider slot exists.
import {createHash} from 'node:crypto';
const SHA=/^[a-f0-9]{40}$/;
const digest=s=>createHash('sha256').update(s).digest('hex');
export function readDeclaredCandidatePaths(body){
 const lines=String(body??'').split(/\r?\n/).filter(line=>line.startsWith('Change-Scope:'));
 if(lines.length!==1)return null;
 const paths=lines[0].slice('Change-Scope:'.length).split(',').map(p=>p.trim());
 if(!paths.length||paths.length>128||paths.some(p=>!p)||new Set(paths).size!==paths.length)return null;
 return paths;
}
export async function consumeReviewedWriterHandoff({cwd,manifest,manifestBytes,preflight,github,slot,transport,authorizedPgQuery,holder,ttlSeconds=120,prepareUnion,publishUnion}={}){
 if(typeof slot?.readReservation!=='function'||typeof slot?.readPendingReservation!=='function')throw Error('REVIEWED_PROVIDER_SLOT_REQUIRED');
 if(typeof authorizedPgQuery!=='function'||typeof github?.readReviewedPR!=='function'||typeof github?.readHead!=='function'||typeof transport?.inspect!=='function'||typeof transport?.pushExact!=='function'||typeof transport?.readCommit!=='function'||typeof prepareUnion!=='function'||typeof publishUnion!=='function'||typeof cwd!=='string'||!cwd||!/^github-actions:\d+:\d+$/.test(holder||''))throw Error('REVIEWED_CONSUMER_CONTEXT_REQUIRED');
 if(typeof manifestBytes!=='string'||digest(manifestBytes)!==preflight?.manifestSha256||preflight.writeAuthorized!==false)throw Error('REVIEWED_CONSUMER_PREFLIGHT_REQUIRED');
 const reviewed=JSON.parse(manifestBytes), proof=Object.freeze({...preflight});
 if(JSON.stringify(reviewed)!==JSON.stringify(manifest)||reviewed.contract!=='brain-writer-patch-handoff-v2'||!Number.isSafeInteger(reviewed.prNumber)||reviewed.prNumber<1||reviewed.branch==='main'||!reviewed.branch||!reviewed.obligation||![reviewed.expectedHead,reviewed.expectedBase,proof.executionMainSha].every(s=>SHA.test(s||''))||proof.headSha!==reviewed.expectedHead||proof.prBaseSha!==reviewed.expectedBase||proof.branch!==reviewed.branch||proof.obligation!==reviewed.obligation)throw Error('REVIEWED_CONSUMER_IDENTITY_UNPROVEN');
 const pr=await github.readReviewedPR(reviewed.prNumber);
 if(pr?.open!==true||pr.number!==reviewed.prNumber||pr.headSha!==reviewed.expectedHead||pr.baseSha!==reviewed.expectedBase||pr.branch!==reviewed.branch||pr.obligation!==reviewed.obligation)throw Error('REVIEWED_CANDIDATE_DRIFT');
 const paths=pr.declaredPaths;
 if(!Array.isArray(paths)||!Array.isArray(reviewed.candidatePaths)||!paths.length||paths.length>128||paths.some(p=>typeof p!=='string'||!p)||new Set(paths).size!==paths.length||JSON.stringify([...paths].sort())!==JSON.stringify([...reviewed.candidatePaths].sort()))throw Error('REVIEWED_NATIVE_SCOPE_UNPROVEN');
 if(await github.readHead('main')!==proof.executionMainSha||await github.readHead(reviewed.branch)!==reviewed.expectedHead)throw Error('REVIEWED_REF_DRIFT');
 // The union independently verifies the exact Git tree delta; the CAS core
 // independently rechecks reservation, fence, lease, intent and readback.
 const prepared=prepareUnion({cwd,manifest:reviewed,manifestBytes,preflight:proof,declaredPaths:[...paths]});
 return publishUnion({manifest:reviewed,preflight:proof,prepared,holder,authorizedPgQuery,github,slot,transport,ttlSeconds});
}
