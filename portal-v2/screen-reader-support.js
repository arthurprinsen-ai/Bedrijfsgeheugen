/* VoiceOver en TalkBack: elke pagina krijgt een eigen titel, de focus gaat naar de paginakop
   en wat achter de pagina ligt is niet meer te bereiken. De schermlezer zelf zit in de telefoon. */
const SITE='Bedrijfsgeheugen';

export function pageTitle(heading=''){
  const name=String(heading||'').replace(/\s+/g,' ').trim();
  return name?`${name} · ${SITE}`:`${SITE} · Klantenportaal`;
}

/** Alleen bij een echte paginawissel verplaatsen we de focus, nooit bij laden of bij het sluiten van het menu. */
export function shouldMoveFocus({previous,target}={}){
  return Boolean(previous)&&Boolean(target)&&!String(target).startsWith('hub:')&&target!==previous;
}

export function mountScreenReaderSupport({documentRef=globalThis.document,subscribeRoute,initialTarget='overzicht'}={}){
  const main=documentRef?.querySelector?.('main.main');
  if(!main||documentRef.querySelector('[data-skip-to-content]'))return null;
  main.id||='portalMain';

  const skip=documentRef.createElement('a');
  skip.href=`#${main.id}`;skip.className='sr-skip';skip.dataset.skipToContent='v1';skip.textContent='Direct naar de inhoud';
  skip.addEventListener('click',event=>{event.preventDefault();heading()?.focus();});
  documentRef.body.prepend(skip);

  const view=()=>documentRef.getElementById('portalView');
  const open=()=>view()?.classList.contains('open')===true;
  const heading=()=>{
    const node=open()?(view().querySelector('#pvTitle')):main.querySelector('.welcome h1');
    if(node&&!node.hasAttribute('tabindex'))node.tabIndex=-1;
    return node;
  };
  let observed=null,page=String(initialTarget).startsWith('hub:')?'overzicht':initialTarget;
  const syncBackground=()=>{
    const isOpen=open();
    main.inert=isOpen;
    const dock=documentRef.querySelector('.portal-mobile-primary');
    if(!dock)return;
    if(!isOpen){dock.inert=false;return;}
    dock.inert=false;
    const box=dock.getBoundingClientRect();
    const top=box.width?documentRef.elementFromPoint(box.left+box.width/2,box.top+box.height/2):null;
    dock.inert=!dock.contains(top);
  };
  const name=()=>{documentRef.title=open()?pageTitle(heading()?.textContent):pageTitle('Overzicht');};
  const watch=()=>{
    const root=view();if(!root||root===observed)return;
    observed=root;new MutationObserver(()=>{syncBackground();name();}).observe(root,{attributes:true,attributeFilter:['class','data-page-id']});
  };
  const announce=({target}={})=>{
    const previous=page,move=shouldMoveFocus({previous,target});
    if(target&&!String(target).startsWith('hub:'))page=target;
    // Twee frames: de pagina moet getekend zijn voordat de kop te focussen is.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      watch();syncBackground();
      const node=heading();
      name();
      if(move)node?.focus({preventScroll:true});
    }));
  };
  new MutationObserver((_,watcher)=>{watch();if(observed){syncBackground();name();watcher.disconnect();}}).observe(documentRef.body,{childList:true});
  const unsubscribe=subscribeRoute?.(announce);
  announce({target:initialTarget});
  return {announce,destroy(){unsubscribe?.();skip.remove();}};
}
