// Run with: deno test --no-config --allow-net=127.0.0.1 --allow-env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY tests/brain-runtime-edge-http-replay.test.ts
// Uses real Deno HTTP servers and an in-memory PostgREST double, never production.
function equal(actual: unknown, expected: unknown, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
Deno.test('runtime ingest HTTP rejects spoofed post evidence and admits a canonical post', async () => {
  const originalServe = Deno.serve;
  const actions: Record<string, unknown>[] = [];
  const events: Record<string, unknown>[] = [];
  let seq = 0;
  const mock = originalServe({hostname:'127.0.0.1',port:0,onListen:()=>{}}, async req => {
    const path = new URL(req.url).pathname;
    const method = req.method;
    const body = method === 'POST' || method === 'PATCH' ? await req.json() : null;
    if (path.endsWith('/powerhouse_device_tokens') && method === 'GET') return Response.json([{scopes:['ingest','health']}]);
    if (method === 'PATCH') return new Response(null,{status:204});
    if (path.endsWith('/powerhouse_runtime_events') && method === 'POST') {const event={...body,event_id:`event-${++seq}`};events.push(event);return Response.json([event]);}
    if (path.endsWith('/powerhouse_sales_actions') && method === 'POST') {actions.push(body);return Response.json([{...body,action_id:`action-${seq}`}]);}
    if (method === 'GET') return Response.json([]);
    throw new Error(`Unexpected test REST request ${method} ${path}`);
  });
  const previousUrl=Deno.env.get('SUPABASE_URL');const previousKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  Deno.env.set('SUPABASE_URL',`http://127.0.0.1:${mock.addr.port}`);Deno.env.set('SUPABASE_SERVICE_ROLE_KEY','fixture-not-a-credential');
  let edge: Deno.HttpServer<Deno.NetAddr>|undefined;
  try {
    Deno.serve = ((handler: Deno.ServeHandler<Deno.NetAddr>) => {
      edge=originalServe({hostname:'127.0.0.1',port:0,onListen:()=>{}},handler);return edge;
    }) as typeof Deno.serve;
    await import('../supabase/functions/powerhouse-runtime/index.ts');
    Deno.serve=originalServe;
    if (!edge) throw new Error('runtime did not register HTTP handler');
    const origin=`http://127.0.0.1:${(edge as Deno.HttpServer<Deno.NetAddr>).addr.port}`;
    const send=async (postUrl:string, token=true, aliases:Record<string,string>={})=>{
      const res=await fetch(`${origin}/ingest`,{method:'POST',headers:{'content-type':'application/json',...(token?{'x-powerhouse-token':'fixture-token'}:{})},body:JSON.stringify({event:{event_type:'linkedin_post_observed',postUrl,postText:'AI en data voor organisatie',dedupe_key:postUrl,...aliases}})});
      return {status:res.status,json:await res.json()};
    };
    const denied=await send('https://www.linkedin.com/posts/test',false);equal(denied.status,401,'unauthorized HTTP');equal(events.length,0,'no events for unauthorized');
    for(const url of ['https://example.org/linkedin.com/posts/x','https://linkedin.com.example.org/posts/x','https://www.linkedin.com@evil.example/posts/x','http://www.linkedin.com/posts/x','https://www.linkedin.com:8443/posts/x']){
      const r=await send(url);equal(r.status,201,'record observation');equal(r.json.decision.actionable,false,'reject spoof');equal(r.json.action,null,'no action');
    }
    equal(actions.length,0,'no actions for spoofed posts');
    const url='https://www.linkedin.com/posts/example-123';const accepted=await send(url);equal(accepted.status,201,'canonical HTTP');equal(accepted.json.decision.actionable,true,'canonical action');equal(accepted.json.decision.action_type,'reply_post','action type');equal(actions.length,1,'one suggested action');equal(actions[0].source_url,url,'exact source URL');equal(actions[0].status,'suggested','not sent');
    const aliased=await send(url,true,{threadUrl:'https://example.org/unrelated'});equal(aliased.status,201,'alias HTTP');equal(actions[1].source_url,url,'validated post URL must own action evidence');
    const sourceOnly=await send('',true,{sourceUrl:url});equal(sourceOnly.status,201,'source alias HTTP');equal(actions[2].source_url,url,'sourceUrl fallback must retain validated evidence');
  } finally {
    Deno.serve=originalServe;
    if(previousUrl===undefined)Deno.env.delete('SUPABASE_URL');else Deno.env.set('SUPABASE_URL',previousUrl);
    if(previousKey===undefined)Deno.env.delete('SUPABASE_SERVICE_ROLE_KEY');else Deno.env.set('SUPABASE_SERVICE_ROLE_KEY',previousKey);
    if(edge)await (edge as Deno.HttpServer<Deno.NetAddr>).shutdown();await mock.shutdown();
  }
});
