/* Bedrijfsgeheugen installed web app: network-only navigation.
   No private tenant data, tokens, API traffic, HTML, scans or outcomes are ever
   cached; no background sync, analytics, cron or business-side worker.
   Push (decision Arthur, 2 January 2027): shows one message a day at most, sent by the server only when
   something waits. The text holds a count, never names, amounts or subjects. */
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim());});
const START='/portal-v2/?vandaag=1';
self.addEventListener('push',event=>{
 let message={};try{message=event.data?.json()||{};}catch{/* lege melding: toon de standaardtekst */}
 const count=Number(message.count)||0;
 const show=self.registration.showNotification(String(message.title||'Er vraagt iets je aandacht').slice(0,80),{
  body:String(message.body||'Tik om te beginnen.').slice(0,160),lang:'nl',tag:'bedrijfsgeheugen-vandaag',renotify:false,
  icon:'/assets/bg-app-icon-192.png',badge:'/assets/bg-app-icon-192.png',data:{url:START}
 });
 event.waitUntil(Promise.all([show,count&&self.navigator.setAppBadge?self.navigator.setAppBadge(count).catch(()=>{}):null]));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const open=windows.find(client=>new URL(client.url).pathname.startsWith('/portal-v2/'));
  if(open){open.postMessage({type:'bg:vandaag'});return open.focus();}
  return self.clients.openWindow(START);
 })());
});
const offline='<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#102f3a"><title>Verbinding nodig · Bedrijfsgeheugen</title><style>body{margin:0;display:grid;place-items:center;min-height:100dvh;padding:24px;box-sizing:border-box;font:16px/1.5 system-ui;background:#f7f9fc;color:#102f3a}main{max-width:440px;background:#fff;border:1px solid #dfe8eb;padding:26px;border-radius:22px}h1{line-height:1.2}a{color:#115f63;font-weight:700}</style></head><body><main><h1>Je bent offline</h1><p>Voor actuele bedrijfsgegevens en acties is een verbinding nodig. We bewaren geen vertrouwelijke bedrijfsgegevens op dit apparaat.</p><p><a href="https://www.bedrijfsgeheugen.nl/portal-v2/">Opnieuw openen</a></p></main></body></html>';
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.mode!=='navigate')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||url.pathname.startsWith('/.netlify/')||url.pathname.startsWith('/api/'))return;
 event.respondWith(fetch(request).catch(()=>new Response(offline,{
  status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
 })));
});
