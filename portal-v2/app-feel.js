/* Het gevoel van een app: een pagina schuift rustig in beeld en een afgeronde handeling geeft een tikje.
   Nooit verplicht voor de werking, en uit bij 'minder beweging'. */
const calm=win=>win.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches===true;

export function tap(pattern=12,nav=globalThis.navigator){
  try{return nav?.vibrate?.(pattern)===true;}catch{return false;}
}

export function mountAppFeel({documentRef=globalThis.document,windowRef=globalThis.window,subscribeRoute}={}){
  let previous='overzicht';
  subscribeRoute?.(({target}={})=>{
    if(!target||String(target).startsWith('hub:')||target===previous)return;
    const back=target==='overzicht';previous=target;
    if(calm(windowRef))return;
    windowRef.requestAnimationFrame(()=>{
      const node=back?documentRef.querySelector('main.main'):documentRef.querySelector('#portalView.open .pvbody');
      // Alleen doorzichtigheid en verschuiving: de inhoud blijft meteen leesbaar en bedienbaar.
      node?.animate?.([{opacity:.4,transform:`translateX(${back?-14:14}px)`},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'});
    });
  });
  // Opslaan bevestigd: kort tikje op toestellen die dat kunnen.
  new MutationObserver(records=>{for(const {target} of records)if(target.dataset?.saveStatus==='saved')tap([10,40,16]);})
    .observe(documentRef.body,{subtree:true,attributes:true,attributeFilter:['data-save-status']});
}
