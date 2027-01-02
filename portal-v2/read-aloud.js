/* Lees voor: leest de zichtbare pagina voor met een Nederlandse stem die op het apparaat zelf staat.
   Een stem van een externe dienst gebruiken we niet: dan zouden bedrijfsgegevens het apparaat verlaten. */
const MAX=220;
const BLOCKS='h1,h2,h3,h4,h5,p,li,summary,label,legend,th,td,small,strong,b,div,span';
const SKIP='script,style,svg,canvas,[aria-hidden="true"],[hidden],[data-read-aloud],.pvclose,.rb-groet,[role="tablist"]';
const SPEEDS=Object.freeze([[0.85,'Rustig'],[1,'Normaal'],[1.25,'Snel']]);

const lang=voice=>String(voice?.lang||'').replace('_','-').toLowerCase();
export function pickDutchVoice(voices=[]){
  const local=[...voices].filter(voice=>voice?.localService===true&&/^nl(-|$)/.test(lang(voice)));
  return local.find(voice=>lang(voice)==='nl-nl')||local[0]||null;
}

export function spokenText(value=''){
  const text=String(value).replace(/[\p{Extended_Pictographic}\uFE0F✦⚑◎◈⌂☰→←↑↓×•]/gu,' ').replace(/\s+/g,' ').trim();
  return /^[—–-]$/.test(text)?'nog niet bekend':text.replace(/\s\*$/,', verplicht');
}

export function chunkText(text,max=MAX){
  const out=[];
  for(const sentence of String(text).match(/[^.!?]+[.!?]*\s*/g)||[]){
    let rest=sentence.trim();
    while(rest.length>max){const cut=rest.lastIndexOf(' ',max);const at=cut>max/2?cut:max;out.push(rest.slice(0,at).trim());rest=rest.slice(at).trim();}
    if(!rest)continue;
    const last=out.length-1;
    if(last>=0&&out[last].length+rest.length+1<=max)out[last]+=` ${rest}`;else out.push(rest);
  }
  return out;
}

const fieldValue=field=>{
  if(field.type==='password')return '';
  if(field.tagName==='SELECT')return field.selectedOptions?.[0]?.textContent||'';
  if(field.type==='checkbox'||field.type==='radio')return field.checked?'aan':'uit';
  return field.value||'nog leeg';
};

/** Zichtbare tekst in leesvolgorde, met het element erbij zodat we kunnen aanwijzen waar we zijn. */
export function readableBlocks(container){
  const blocks=[];if(!container)return blocks;
  const visit=node=>{
    if(node.nodeType===3){
      const text=spokenText(node.data);if(!text)return;
      const element=node.parentElement.closest(BLOCKS)||node.parentElement;
      const last=blocks[blocks.length-1];
      if(last?.element===element)last.text+=` ${text}`;else blocks.push({element,text});
      return;
    }
    if(node.nodeType!==1||node.matches(SKIP)||node.checkVisibility?.({visibilityProperty:true})===false)return;
    if(node.matches('button,a')){
      // Alleen de hoofdactie: alle knoppen opnoemen maakt luisteren vermoeiend.
      if(!node.matches('.pvprimary,.eh-main-action'))return;
      const text=spokenText(node.getAttribute('aria-label')||node.textContent);
      if(text)blocks.push({element:node,text:`Knop: ${text}.`});
      return;
    }
    if(node.matches('input,select,textarea')){
      const value=spokenText(fieldValue(node));if(value)blocks.push({element:node,text:`Ingevuld: ${value}.`});
      return;
    }
    node.childNodes.forEach(visit);
  };
  visit(container);
  return blocks;
}

export function createReader({synth,Utterance,onBlock=()=>{},onState=()=>{}}={}){
  let run=0,queue=[],current=null,chosen=null,state='stil',rate=1;
  const set=next=>{state=next;onState(next);};
  const stop=()=>{run+=1;queue=[];current=null;synth?.cancel?.();onBlock(null);set('stil');};
  const next=(id,voice)=>{
    if(id!==run)return;
    const item=queue.shift();if(!item){stop();return;}
    current=item;onBlock(item.element);
    const speech=new Utterance(item.text);speech.voice=voice;speech.lang=voice.lang;speech.rate=rate;
    speech.onend=()=>next(id,voice);
    speech.onerror=()=>{if(id===run)stop();};
    synth.speak(speech);
  };
  return {
    state:()=>state,
    setRate(value){rate=value;},
    start(blocks,voice){
      stop();if(!voice||!blocks.length)return false;
      queue=blocks.flatMap(block=>chunkText(block.text).map(text=>({text,element:block.element})));
      chosen=voice;const id=run;set('leest');next(id,voice);return true;
    },
    // Android behandelt pause() als stoppen. Daarom onthouden we het blok en beginnen we daar opnieuw.
    pause(){if(state!=='leest')return;run+=1;synth.cancel();if(current)queue.unshift(current);set('pauze');},
    resume(){if(state!=='pauze')return;const id=++run;set('leest');next(id,chosen);},
    stop
  };
}

export function mountReadAloud({documentRef=globalThis.document,windowRef=globalThis.window,subscribeRoute,stateClient}={}){
  const synth=windowRef?.speechSynthesis,Utterance=windowRef?.SpeechSynthesisUtterance;
  if(!documentRef?.querySelector||documentRef.querySelector('[data-read-aloud]'))return null;
  const make=(tag,text)=>{const node=documentRef.createElement(tag);if(text)node.textContent=text;if(tag==='button')node.type='button';return node;};
  const bar=make('div');bar.className='ra-bar';bar.dataset.readAloud='v1';bar.setAttribute('role','group');bar.setAttribute('aria-label','Pagina voorlezen');
  const play=make('button','Lees voor'),stopButton=make('button','Stop'),speed=make('select'),note=make('p');
  play.className='ra-play';stopButton.className='ra-stop';stopButton.hidden=true;
  speed.className='ra-speed';speed.hidden=true;speed.setAttribute('aria-label','Voorleessnelheid');
  for(const [value,label] of SPEEDS){const option=make('option',label);option.value=String(value);speed.append(option);}
  speed.value='1';note.className='ra-note';note.setAttribute('role','status');
  bar.append(play,stopButton,speed,note);

  let marked=null;
  const mark=element=>{
    marked?.classList.remove('ra-current');marked=element;
    if(!element)return;
    element.classList.add('ra-current');
    const calm=windowRef.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches;
    element.scrollIntoView?.({block:'center',behavior:calm?'auto':'smooth'});
  };
  const reader=createReader({synth,Utterance,onBlock:mark,onState:state=>{
    play.textContent=state==='leest'?'Pauze':state==='pauze'?'Ga verder':'Lees voor';
    stopButton.hidden=speed.hidden=state==='stil';
    bar.classList.toggle('is-active',state!=='stil');
  }});
  const view=()=>{const root=documentRef.getElementById('portalView');return root?.classList.contains('open')?root:null;};
  const place=()=>{
    const root=view(),target=root?root.querySelector('.pvbody'):documentRef.querySelector('main.main .topbar');
    if(!target)return;
    if(root){if(bar.parentElement!==target)target.prepend(bar);}
    else if(bar.previousElementSibling!==target)target.after(bar);
  };
  const blocks=()=>{
    const root=view();
    if(root)return [...readableBlocks(root.querySelector('.pvhead')),...readableBlocks(root.querySelector('.pvbody'))];
    const main=documentRef.querySelector('main.main');
    return [main.querySelector('.welcome'),...[...main.children].filter(node=>!node.matches('.topbar,[data-read-aloud]'))].flatMap(readableBlocks);
  };
  const say=text=>{note.textContent=text;};
  const voice=()=>pickDutchVoice(synth?.getVoices?.()||[]);

  play.addEventListener('click',()=>{
    if(reader.state()==='leest')return reader.pause();
    if(reader.state()==='pauze')return reader.resume();
    if(!synth||!Utterance)return say('Voorlezen werkt niet in deze browser. Gebruik VoiceOver of TalkBack; uitleg staat bij Help.');
    const dutch=voice();
    if(!dutch)return say('Op dit apparaat staat nog geen Nederlandse stem. Zet die aan bij de spraakinstellingen van je telefoon en probeer het opnieuw.');
    say('');reader.start(blocks(),dutch);
  });
  stopButton.addEventListener('click',()=>{reader.stop();play.focus();});
  speed.addEventListener('change',()=>reader.setRate(Number(speed.value)));
  synth?.getVoices?.();
  windowRef?.addEventListener?.('pagehide',reader.stop);
  const person=()=>{const user=stateClient?.getSnapshot?.()?.user;return String(user?.id||user?.email||'');};
  let current=person();
  stateClient?.subscribe?.(()=>{const now=person();if(now!==current){current=now;reader.stop();}});
  const route=()=>{reader.stop();say('');requestAnimationFrame(()=>requestAnimationFrame(place));};
  subscribeRoute?.(route);place();route();
  // Bij een directe link opent de pagina pas na het inloggen, zonder nieuwe route.
  const follow=()=>{const root=documentRef.getElementById('portalView');if(!root)return false;new MutationObserver(place).observe(root,{attributes:true,attributeFilter:['class','data-page-id']});place();return true;};
  if(!follow())new MutationObserver((_,watcher)=>{if(follow())watcher.disconnect();}).observe(documentRef.body,{childList:true});
  return {reader,bar};
}
