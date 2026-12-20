// The approved owner may supply a read-only assignment lookup and the two
// existing receipt writers. No public activation switch, draw or storage key.
export const adviceTarget='https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld';
const id=x=>typeof x==='string' && /^[a-zA-Z0-9:_-]{3,128}$/.test(x);
const exact=(row,key)=>Object.entries(key).every(([k,v])=>row?.[k]===v);
const mounted=new WeakMap();
const previous=new WeakMap();

export function pricingConsent(w){
  try{
    const n=w.navigator;
    return w.location.pathname==='/prijzen' && w.localStorage.getItem('bg_consent')==='granted' &&
      n.webdriver!==true && n.globalPrivacyControl!==true &&
      ![w.doNotTrack,n.doNotTrack,n.msDoNotTrack].includes('1');
  }catch{return false}
}

function rendered(w,node){
  if(!node?.isConnected||node.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
  const r=node.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  for(let p=node;p;p=p.parentElement){
    const s=w.getComputedStyle(p);
    if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)return false;
  }
  return true;
}
function inView(w,node){
  if(w.document.visibilityState!=='visible'||!rendered(w,node))return false;
  const r=node.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  return x>=0&&y>=0&&x<w.innerWidth&&y<w.innerHeight&&node.contains(w.document.elementFromPoint(x,y));
}
function isAdvice(a){
  if(a?.dataset.bgConversion!=='adviesgesprek')return false;
  const href=a.getAttribute('href');
  if(href===adviceTarget)return true;
  if(!href?.startsWith(adviceTarget+'?'))return false;
  const params=new URL(href).searchParams;
  return params.get('utm_term')==='/prijzen'&&[...params.keys()].every(k=>/^utm_(source|medium|content|term|campaign)$/.test(k));
}
function pricingDom(w){
  const root=w.document.querySelector('main [data-bg-commercial-pricing-v1]');
  const choices=root?.querySelector('[data-bg-component="hero"] .choice');
  if(!choices||root.querySelector('[data-tab]')||!root.querySelector('#saas')||!root.querySelector('#expertise'))return null;
  const anchors=['#saas','#expertise'].map(h=>choices.querySelector('a[href="'+h+'"]'));
  const links=[...root.querySelectorAll('#expertise a[data-bg-conversion="adviesgesprek"]')]
    .filter(a=>rendered(w,a));
  if(!anchors.every(a=>rendered(w,a))||links.length!==1||!isAdvice(links[0]))return null;
  return {choices,anchors,control:links[0]};
}

// The provider must read the unique (experiment_key, subject_key) row back.
// A browser flag, session ID or previous analytics event is never an assignment.
export async function mountPricingAdvice(w,owner){
  const blocked=reason=>({reason,exposureVerified:false,promotionAllowed:false});
  if(!owner)return blocked('DISABLED');
  if(!pricingConsent(w))return blocked('CONSENT_REQUIRED');
  const doc=w.document;
  if(mounted.has(doc))return blocked('ALREADY_MOUNTED');
  const dom=pricingDom(w);
  if(!dom||dom.choices.querySelector('[data-bg-conversion="adviesgesprek"]'))return blocked('DOM_DRIFT');
  const {choices,control,anchors}=dom;
  let ctx;
  try{ctx=owner.current()}catch{return blocked('READBACK_UNAVAILABLE')}
  if(!ctx||![ctx.experimentId,ctx.subjectId,ctx.deployId,ctx.policyId].every(id)||
    ctx.tenantId!=='bedrijfsgeheugen'||ctx.page!=='/prijzen')return blocked('SCOPE_REQUIRED');
  const scope=Object.freeze({tenantId:ctx.tenantId,page:ctx.page,experimentId:ctx.experimentId,
    subjectId:ctx.subjectId,deployId:ctx.deployId,policyId:ctx.policyId});
  let extra=null,stopped=false,off,seen=false,clicked=false,frame=0,receipt;
  const controller=new AbortController();
  const {signal}=controller;
  function stop(){
    if(stopped)return;
    stopped=true;
    controller.abort();
    w.cancelAnimationFrame(frame);
    extra?.remove();
    mounted.delete(doc);
    off?.();
  }
  function valid(){
    try{
      if(stopped||!pricingConsent(w))return false;
      const c=owner.current();
      return exact(c,scope)&&c.human===true&&c.consent===true&&c.eligible===true&&
        c.productionVerified===true&&c.adminActivated===true&&c.rollback===false&&
        c.activeExperimentCount===1&&c.activeUntil>Date.now()&&Number.isSafeInteger(c.activeUntil)&&
        isAdvice(control)&&control.isConnected&&choices.isConnected&&
        anchors[0].getAttribute('href')==='#saas'&&anchors[1].getAttribute('href')==='#expertise'&&
        anchors.every(node=>node.parentNode===choices)&&
        choices.querySelectorAll('a[data-bg-conversion="adviesgesprek"]').length===(extra?1:0)&&
        (!extra||(extra.parentNode===choices&&isAdvice(extra)));
    }catch{return false}
  }
  function check(){if(!valid())stop()}
  const denied=reason=>{stop();return blocked(reason)};
  if(!valid())return blocked('NOT_AUTHORIZED');
  mounted.set(doc,stop);
  try{
    w.addEventListener('pagehide',stop,{signal});
    w.addEventListener('storage',check,{signal});
    doc.addEventListener('click',e=>{if(e.target.closest?.('#bgCookieDeny'))stop()},{capture:true,signal});
    off=owner.subscribe(check);
    if(stopped){off?.();return blocked('REVOKED')}
    if(typeof off!=='function'||typeof owner.recordExposureOnce!=='function'||typeof owner.recordAdviceClickOnce!=='function'||!valid())return denied('ROLLBACK_UNAVAILABLE');
    const a=Object.freeze({...await owner.readAssignment(scope,{signal})});
    if(!valid()||pricingDom(w)?.control!==control||!exact(a,scope)||a.persisted!==true||a.readbackVerified!==true||
       !id(a.assignmentId)||!['holdout','treatment'].includes(a.arm)||
       !Number.isSafeInteger(a.assignedAt)||a.assignedAt<=0||a.assignedAt>Date.now()||
       !Number.isSafeInteger(a.horizonEnd)||a.horizonEnd<=Date.now()||!rendered(w,control))
      return denied('ASSIGNMENT_UNPROVEN');
    // Reject a changed receipt on remount. Cross-page stability comes from
    // the canonical unique assignment, never a new randomization on the client.
    const last=previous.get(doc);
    if(last&&(!exact(last,scope)||last.assignmentId!==a.assignmentId||last.arm!==a.arm))
      return denied('ASSIGNMENT_DRIFT');
    const event=Object.freeze({...scope,assignmentId:a.assignmentId,arm:a.arm,target:adviceTarget});
    previous.set(doc,event);
    if(event.arm==='treatment'){
      extra=doc.createElement('a');
      extra.className='off';
      extra.href=adviceTarget;
      extra.textContent=control.textContent;
      extra.dataset.bgConversion='adviesgesprek';
      extra.dataset.bgPageRole='money';
      extra.dataset.bgFunnelStage='decide';
      choices.append(extra);
    }
    const visible=()=>rendered(w,control)&&anchors.every(node=>inView(w,node))&&(!extra||inView(w,extra));
    async function observe(){
      if(!valid()||Date.now()>=a.horizonEnd){stop();return}
      if(seen)return;
      if(!visible())return;
      seen=true;
      try{
        const r=await owner.recordExposureOnce(event,{signal});
        if(!valid()||Date.now()>=a.horizonEnd||!exact(r,event)||r.persisted!==true||!id(r.exposureId)||
          !Number.isSafeInteger(r.exposedAt)||r.exposedAt<a.assignedAt||r.exposedAt>=a.horizonEnd||
          r.exposedAt>Date.now()){stop();return}
        receipt=Object.freeze({...event,exposureId:r.exposureId});
      }catch{stop()}
    }
    // Both arms use the same hero opportunity. The lower consultation link
    // remains intact. Do not change navigation or count a click as a booking.
    doc.addEventListener('click',async e=>{
      if(!e.isTrusted||!receipt||clicked)return;
      const link=e.target.closest?.('a');
      if(!link||!(link===control||link===extra)||!isAdvice(link)||!inView(w,link))return;
      if(!valid()||Date.now()>=a.horizonEnd){stop();return}
      clicked=true;
      try{await owner.recordAdviceClickOnce(receipt,{signal})}catch{stop()}
    },{capture:true,signal});
    const schedule=()=>{
      if(seen||stopped)return;
      w.cancelAnimationFrame(frame);
      frame=w.requestAnimationFrame(observe);
    };
    for(const name of ['scroll','resize','visibilitychange'])w.addEventListener(name,schedule,{signal,capture:true});
    schedule();
    const timer=w.setInterval(()=>{if(!valid()||Date.now()>=a.horizonEnd)stop();else schedule()},1000);
    signal.addEventListener('abort',()=>w.clearInterval(timer),{once:true});
    return {stop,get exposureVerified(){return Boolean(receipt)&&!stopped},promotionAllowed:false};
  }catch{return denied('READBACK_UNAVAILABLE')}
}

const endpoint='https://adhjwmvyoixzjtmiroln.supabase.co/functions/v1/bg-interactie';
export async function connectPricing(w,deploy,{session,page}={}){
  if(!id(deploy)||!pricingConsent(w)||!pricingDom(w)||!id(session)||!id(page))return;
  let ctx,withdrawn=false;
  async function send(action,event={},signal){
    if(action!=='withdraw'&&(withdrawn||!pricingConsent(w)))throw Error('CONSENT_REQUIRED');
    const res=await w.fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
      signal,keepalive:action==='withdraw'||action==='adviceClicks',
      headers:{'content-type':'text/plain'},body:JSON.stringify({pricing:'controlled-v1',action,
        session,page,deploy,consent:action!=='withdraw',assignmentId:event.assignmentId,exposureId:event.exposureId})});
    if(!res.ok)throw Error('UNVERIFIED');
    return res.json();
  }
  function withdraw(){
    if(withdrawn)return;
    withdrawn=true;ctx=null;
    void send('withdraw').catch(()=>{});
  }
  w.addEventListener('bg-pricing-withdraw',withdraw,{once:true});
  w.addEventListener('storage',()=>{if(!pricingConsent(w))withdraw()});
  try{
    ctx=await send('open');
    if(withdrawn||!pricingConsent(w)||ctx.deployId!==deploy)return;
    const owner={
      current:()=>withdrawn?null:ctx,
      subscribe(check){
        let busy=false;
        const timer=w.setInterval(async()=>{
          if(busy||withdrawn)return;
          if(!pricingConsent(w)){withdraw();check();return}
          busy=true;
          try{
            const r=await send('read');
            ctx=ctx&&r.assignmentId===ctx.assignmentId&&r.arm===ctx.arm?r:null;
          }catch{ctx=null}
          finally{busy=false;check()}
        },10000);
        return ()=>w.clearInterval(timer);
      },
      async readAssignment(scope,{signal}){
        const r=await send('read',{},signal);
        if(!ctx||ctx.assignmentId!==r.assignmentId||ctx.arm!==r.arm)throw Error('ASSIGNMENT_DRIFT');
        return r;
      },
      recordExposureOnce:(event,{signal})=>send('exposure',event,signal),
      recordAdviceClickOnce:event=>send('adviceClicks',event)
    };
    return await mountPricingAdvice(w,owner);
  }catch{return}
}
if(typeof window!=='undefined'){
  const deploy=window.document.querySelector('script[src="/assets/pricing-advice.mjs"]')?.dataset.pricingDeploy;
  if(deploy)window.addEventListener('bg-pricing-page',e=>void connectPricing(window,deploy,e.detail),{once:true});
}
