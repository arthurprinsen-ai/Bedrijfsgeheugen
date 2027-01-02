/* Signalen zoals in een gewone app: getal op de bel, op 'Vandaag' en op het app-icoon, een melding op de telefoon,
   en daarna één ding tegelijk afhandelen. De inhoud komt alleen uit attention.mjs. */
import { attentionItems, localDay } from './attention.mjs';
import { tap } from './app-feel.js';

const API='/api/portal-phone-signals';
const bytes=value=>Uint8Array.from(atob(String(value).replace(/-/g,'+').replace(/_/g,'/')),char=>char.charCodeAt(0));

/** Wat kan dit toestel? Op iPhone en iPad werkt een melding alleen vanaf het beginscherm. */
export function phoneSupport(win=globalThis.window){
  const nav=win?.navigator||{};
  const ios=/iPhone|iPad|iPod/.test(nav.userAgent||'')||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
  const installed=nav.standalone===true||win?.matchMedia?.('(display-mode:standalone)')?.matches===true;
  if(ios&&!installed)return 'install';
  if(!nav.serviceWorker||!win?.PushManager||!win?.Notification)return 'unsupported';
  return win.Notification.permission==='denied'?'denied':'ready';
}

export function finishTask(items,id){
  const key=String(id).replace(/^taak:/,'');
  return (Array.isArray(items)?items:[]).map((task,index)=>String(task?.id||task?.sourceTaskId||index)===key?{...task,status:'Afgerond',done:true}:task);
}

export function mountPhoneSignals({documentRef=globalThis.document,windowRef=globalThis.window,stateClient,domainState,navigate}={}){
  const doc=documentRef,nav=windowRef.navigator;
  const panel=doc.getElementById('portalNotificationsPanel'),bell=doc.getElementById('portalNotifications');
  if(!panel||!bell||doc.querySelector('[data-phone-signals]'))return null;
  const make=(tag,className,content)=>{const node=doc.createElement(tag);if(className)node.className=className;if(content)node.textContent=content;if(tag==='button')node.type='button';return node;};
  const signedIn=()=>{const snap=stateClient?.getSnapshot?.();return Boolean(snap?.user?.id)&&!stateClient?.isDemo?.()&&['authenticated','empty'].includes(snap.mode);};
  const items=()=>signedIn()?attentionItems(domainState?.get?.()||{}):[];

  // Meldingenpaneel
  const box=make('section','ps-box');box.dataset.phoneSignals='v1';
  const summary=make('p','ps-summary'),start=make('button','ps-start','Begin met vandaag'),toggle=make('button','ps-toggle'),note=make('p','ps-note');
  note.setAttribute('role','status');box.append(summary,start,toggle,note);
  panel.querySelector('.portal-popover-head').after(box);

  // Strook op het overzicht
  const strip=make('button','ps-strip');strip.hidden=true;
  doc.querySelector('main.main .topbar')?.after(strip);

  // Eén ding tegelijk
  const dialog=make('dialog','vd');dialog.setAttribute('aria-labelledby','vdTitle');
  const close=make('button','vd-close','Sluiten'),progress=make('p','vd-progress'),card=make('div','vd-card');
  dialog.append(close,progress,card);doc.body.append(dialog);
  let queue=[],at=0,undo=null;
  const show=()=>{
    card.replaceChildren();
    const item=queue[at];
    const title=make('h2','',item?item.title:queue.length?'Klaar voor vandaag':'Niets dringends vandaag');title.id='vdTitle';title.tabIndex=-1;
    progress.textContent=item?`${at+1} van ${queue.length}`:'';
    card.append(title);
    if(item){
      card.append(make('p','vd-why',item.why));
      const open=make('button','vd-main',item.action);
      open.addEventListener('click',()=>{dialog.close();navigate?.(item.page);});
      card.append(open);
      if(item.kind==='taak'){const done=make('button','vd-second','Is klaar');done.addEventListener('click',()=>void complete(item,done));card.append(done);}
      const next=make('button','vd-second',at+1<queue.length?'Volgende':'Later');next.addEventListener('click',()=>step(1));card.append(next);
    }else{
      card.append(make('p','vd-why',queue.length?'Je hebt alles gezien. Wat je niet hebt afgerond, staat morgen weer klaar.':'Zodra er iets van je gevraagd wordt, zie je het hier.'));
      const ok=make('button','vd-main','Terug naar overzicht');ok.addEventListener('click',()=>dialog.close());card.append(ok);
    }
    if(undo){const back=make('button','vd-second','Ongedaan maken');const restore=undo;back.addEventListener('click',()=>void restore());card.append(back);}
    title.focus();
  };
  const step=delta=>{undo=null;at=Math.max(0,Math.min(queue.length,at+delta));tap(8,nav);show();};
  const save=async tasks=>{domainState.set('portal.tasks.items',tasks);await domainState.flush();if(!['saved','idle'].includes(domainState.status?.()))throw new Error('NOT_SAVED');};
  const complete=async(item,button)=>{
    if(!['saved','idle'].includes(domainState?.status?.()))return void(button.textContent='Even wachten, er wordt nog opgeslagen');
    const before=domainState.get('portal.tasks.items')||[];button.disabled=true;button.textContent='Opslaan…';
    try{
      await save(finishTask(before,item.id));tap([10,40,16],nav);
      const index=at;undo=async()=>{undo=null;try{await save(before);at=index;}finally{refresh();show();}};
      at+=1;refresh();show();
    }catch{domainState.set('portal.tasks.items',before);button.disabled=false;button.textContent='Niet opgeslagen. Probeer opnieuw';}
  };
  const openToday=()=>{queue=items();at=0;undo=null;panel.hidden=true;bell.setAttribute('aria-expanded','false');if(!dialog.open)dialog.showModal();show();};
  let from=null;
  card.addEventListener('pointerdown',event=>{from=event.target.closest('button')?null:event.clientX;});
  card.addEventListener('pointerup',event=>{if(from===null)return;const moved=event.clientX-from;from=null;if(Math.abs(moved)>60&&queue.length)step(moved<0?1:-1);});
  close.addEventListener('click',()=>dialog.close());
  start.addEventListener('click',openToday);strip.addEventListener('click',openToday);

  // Getallen
  const setBadge=(host,count,label)=>{
    let badge=host?.querySelector('.ps-badge');
    if(!count){badge?.remove();return;}
    if(!badge){badge=make('span','ps-badge');host.append(badge);}
    badge.textContent=String(count);badge.setAttribute('aria-label',label);
  };
  const refresh=()=>{
    const count=items().length,label=count===1?'1 ding vraagt aandacht':`${count} dingen vragen aandacht`;
    setBadge(bell,count,label);setBadge(doc.querySelector('[data-mobile-primary-target="overzicht"]'),count,label);
    bell.setAttribute('aria-label',count?`Meldingen, ${label}`:'Meldingen');
    summary.textContent=!signedIn()?'Log in om te zien wat er van je gevraagd wordt.':count?`${label.charAt(0).toUpperCase()+label.slice(1)}.`:'Er vraagt nu niets je aandacht.';
    start.hidden=!count;strip.hidden=!count;
    strip.textContent=count===1?'1 ding vraagt vandaag je aandacht':`${count} dingen vragen vandaag je aandacht`;
    try{void (count?nav.setAppBadge?.(count):nav.clearAppBadge?.())?.catch?.(()=>{});}catch{/* niet elk toestel heeft een getal op het icoon */}
  };

  // Meldingen op de telefoon
  const registration=async()=>await nav.serviceWorker.getRegistration('/portal-v2/')||await nav.serviceWorker.register('/portal-v2/bg-app-sw.js',{scope:'/portal-v2/'});
  const call=async(method,body)=>{
    const response=await windowRef.fetch(API,{method,credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
    if(!response.ok)throw new Error(`PHONE_SIGNALS_${response.status}`);return response.json();
  };
  let active=false;
  const paint=message=>{
    const support=phoneSupport(windowRef);
    toggle.hidden=!signedIn()||support==='unsupported'||support==='install';
    toggle.textContent=active?'Meldingen op deze telefoon uitzetten':'Meldingen op deze telefoon aanzetten';
    toggle.setAttribute('aria-pressed',String(active));
    note.textContent=message??({
      install:'Meldingen op iPhone of iPad: tik in Safari op Deel en kies Zet op beginscherm. Open het portaal daarna vanaf je beginscherm en zet meldingen hier aan.',
      unsupported:'Deze browser kan geen meldingen sturen.',
      denied:'Meldingen staan uit in de instellingen van je telefoon. Zet ze daar aan voor Bedrijfsgeheugen.',
      ready:active?'Je krijgt om 8 uur een melding, alleen als er iets van je gevraagd wordt. Zonder namen of bedragen.':'Eén melding per dag, om 8 uur, en alleen als er iets van je gevraagd wordt.'
    })[support];
  };
  const turnOn=async()=>{
    // Toestemming vragen is de eerste stap na de tik; anders weigert iOS.
    if(await windowRef.Notification.requestPermission()!=='granted')return paint();
    const worker=await registration();await nav.serviceWorker.ready;
    const {publicKey}=await call('GET');
    const subscription=await worker.pushManager.getSubscription()||await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(publicKey)});
    const result=await call('POST',{subscription:subscription.toJSON()});
    active=true;tap([10,40,16],nav);
    paint(result.confirmation==='SENT'?'Gelukt. Je krijgt nu een eerste melding ter controle.':'Aangezet, maar de eerste melding kwam niet weg. Morgen proberen we het opnieuw.');
  };
  const turnOff=async({server=true}={})=>{
    const subscription=await (await nav.serviceWorker.getRegistration('/portal-v2/'))?.pushManager?.getSubscription?.();
    if(subscription){if(server)await call('DELETE',{endpoint:subscription.endpoint}).catch(()=>null);await subscription.unsubscribe();}
    active=false;paint();
  };
  toggle.addEventListener('click',async()=>{
    toggle.disabled=true;
    try{await (active?turnOff():turnOn());}catch{paint('Het aanzetten is niet gelukt. Probeer het later opnieuw.');}
    finally{toggle.disabled=false;}
  });
  const detect=async()=>{
    if(!signedIn()||phoneSupport(windowRef)!=='ready')return paint();
    const worker=await nav.serviceWorker.getRegistration('/portal-v2/').catch(()=>null);
    active=Boolean(await worker?.pushManager?.getSubscription?.().catch(()=>null));paint();
  };
  // Na uitloggen hoort dit toestel geen meldingen van de vorige gebruiker meer te krijgen.
  windowRef.netlifyIdentity?.on?.('logout',()=>{if(phoneSupport(windowRef)!=='unsupported')void turnOff({server:false}).catch(()=>{});});

  let who='',wanted=new URLSearchParams(windowRef.location.search).get('vandaag')==='1';
  const sync=()=>{
    const now=signedIn()?String(stateClient.getSnapshot().user.id):'';
    if(now!==who){who=now;if(dialog.open)dialog.close();void detect();}
    refresh();
    if(wanted&&now&&domainState?.initialized?.()!==false){
      wanted=false;const url=new URL(windowRef.location.href);url.searchParams.delete('vandaag');windowRef.history.replaceState(windowRef.history.state,'',url);openToday();
    }
  };
  stateClient?.subscribe?.(sync);domainState?.subscribe?.(sync);
  doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refresh();});
  nav.serviceWorker?.addEventListener?.('message',event=>{if(event.data?.type==='bg:vandaag'&&signedIn())openToday();});
  paint();sync();
  return {openToday,refresh,today:localDay};
}
