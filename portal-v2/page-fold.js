/* Lange pagina's worden een korte lijst: je ziet eerst de onderdelen en opent wat je nodig hebt.
   Alleen vorm. De oorspronkelijke velden en knoppen verhuizen mee, dus opslaan en rekenen blijven gelijk. */
const text=node=>String(node?.textContent||'').replace(/\s+/g,' ').trim();
export const FOLD_RULES=Object.freeze([
  {select:'.strategic-model-grid>.strategic-model',head:'header h3',meta:'header small'},
  {select:'.aic-layer',head:'.aic-layerhead h3',meta:'.aic-layerhead strong',openFirst:true},
  {select:'.v2fullinput>.v2inputgroup',head:'header h3',meta:'header span',openFirst:true},
  {select:'.v2fullinputreview>.v2inputgroup',head:'header h3',openFirst:true},
  {select:'.canvas-card',head:'h3,b',openFirst:true},
  {select:'.v2roadmapcard',title:card=>card.querySelector('[data-card-field="title"]')?.value||'Kaart zonder titel',meta:'output'},
  {select:'.dna>.pvmodule',head:'.pvmodulehead h3',when:node=>/^0[2-9]$/.test(text(node.querySelector('.pvmodulehead span')))},
  {select:'.pvnative .pvmodule',head:'.pvmodulehead h3',when:node=>node.querySelectorAll('.pvworklist>*').length>4,meta:node=>`${node.querySelectorAll('.pvworklist>*').length} onderdelen`}
]);

export function foldSections(root,{pageId='',open=new Map(),rules=FOLD_RULES}={}){
  const doc=root?.ownerDocument;if(!doc)return 0;
  let count=0;
  for(const rule of rules){
    const nodes=[...root.querySelectorAll(rule.select)].filter(node=>!node.dataset.folded&&(!rule.when||rule.when(node)));
    nodes.forEach((node,index)=>{
      const heading=rule.head?node.querySelector(rule.head):null;
      const title=rule.title?rule.title(node):text(heading);
      if(!title)return;
      const key=`${pageId}|${rule.select}|${node.dataset.roadmapId||title}`;
      const details=doc.createElement('details'),summary=doc.createElement('summary'),body=doc.createElement('div');
      details.className='pg-fold';body.className='pg-fold-body';
      const name=doc.createElement(heading?'h3':'span');name.className='pg-fold-title';name.textContent=title;
      summary.append(name);
      const meta=typeof rule.meta==='function'?rule.meta(node):rule.meta?text(node.querySelector(rule.meta)):'';
      if(meta){const extra=doc.createElement('span');extra.className='pg-fold-meta';extra.textContent=meta;summary.append(extra);}
      body.append(...node.childNodes);
      if(heading)heading.hidden=true;
      if(typeof rule.meta==='string'&&rule.head)node.querySelector(rule.meta)?.setAttribute('hidden','');
      details.append(summary,body);node.append(details);node.dataset.folded='v1';
      details.open=open.has(key)?open.get(key):Boolean(rule.openFirst&&index===0);
      details.addEventListener('toggle',()=>open.set(key,details.open));
      count+=1;
    });
  }
  return count;
}

export function mountPageFold({documentRef=globalThis.document}={}){
  const open=new Map();let host=null;
  const attach=()=>{
    const view=documentRef.getElementById('portalView'),native=view?.querySelector('#pvNative');
    if(!native||native===host)return;
    host=native;
    const run=()=>foldSections(view,{pageId:view.dataset.pageId||'',open});
    new MutationObserver(run).observe(native,{childList:true,subtree:true});run();
    // Een link naar een onderdeel opent dat onderdeel ook.
    native.addEventListener('focusin',event=>{
      // De regel zelf niet: aanraken geeft eerst focus en daarna een klik, en die klik zou hem dan weer sluiten.
      if(event.target.closest?.('summary'))return;
      const fold=event.target.matches?.('[data-folded]')?event.target.querySelector('.pg-fold'):event.target.closest?.('.pg-fold');if(fold)fold.open=true;});
  };
  attach();
  if(!host)new MutationObserver((_,watcher)=>{attach();if(host)watcher.disconnect();}).observe(documentRef.body,{childList:true,subtree:true});
}
