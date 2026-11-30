// A burst of TLS/connection errors says nothing about the page itself. Replay such routes
// once, serially and after a cooldown. A route that still fails stays a failure.
const TRANSPORT=/net::ERR_(?:SSL_PROTOCOL_ERROR|CONNECTION_RESET|CONNECTION_CLOSED)\b/;

export const isTransportFailure=result=>
  result?.violations?.length===1&&String(result.violations[0]).startsWith('page.goto:')&&TRANSPORT.test(result.violations[0]);

export async function replayTransportFailures(results,check,{cooldownMs=60000,paceMs=1000,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  const indexes=results.flatMap((result,index)=>isTransportFailure(result)?[index]:[]);
  const summary={attempted:indexes.length,recovered:0,stillFailing:0};
  if(!indexes.length)return summary;
  await sleep(cooldownMs);
  for(const index of indexes){
    const first=results[index];
    const next=await check(first);
    results[index]={...next,transportReplay:{firstViolation:first.violations[0].split('\n')[0]}};
    summary[next.violations.length?'stillFailing':'recovered']++;
    await sleep(paceMs);
  }
  return summary;
}
