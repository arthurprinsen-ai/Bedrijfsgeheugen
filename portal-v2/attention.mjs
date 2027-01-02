/* Wat vraagt nu iets van de ondernemer? Eén bron voor de bel, het app-icoon, 'Vandaag' en de melding op de telefoon.
   Alleen wat de klant zelf heeft vastgelegd: taken met een datum, voorstellen die op akkoord wachten,
   documenten die herzien moeten worden en grenzen die hij zelf instelde. Nooit een schatting of advies. */
import { evaluateSignals } from './signal-detection.js';

const list=value=>Array.isArray(value)?value:[];
const day=value=>/^\d{4}-\d{2}-\d{2}/.test(String(value||''))?String(value).slice(0,10):'';
const text=(value,fallback)=>String(value||'').replace(/\s+/g,' ').trim().slice(0,120)||fallback;
const DONE=/^(afgerond|gereed|klaar|done|completed|geborgd|vervallen|afgewezen)$/i;
const closed=item=>item?.done===true||DONE.test(String(item?.status||'').trim());

export function localDay(now=new Date(),timeZone='Europe/Amsterdam'){
  return new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}

export function attentionItems(state={},{today=localDay()}={}){
  const portal=state?.portal||{},items=[];
  list(portal.tasks?.items).forEach((task,index)=>{
    const due=day(task?.due||task?.dueDate||task?.deadline);
    if(closed(task)||!due||due>today)return;
    items.push({id:`taak:${task.id||task.sourceTaskId||index}`,kind:'taak',title:text(task.title||task.task||task.action,'Taak zonder titel'),
      why:due===today?'Moet vandaag klaar':`Had ${due.split('-').reverse().join('-')} klaar moeten zijn`,due,late:due<today,page:'taken-werkstromen',action:'Open taak'});
  });
  list(portal.changes?.items).forEach((change,index)=>{
    if(String(change?.status||'')!=='Open')return;
    items.push({id:`wijziging:${change.id||change.proposedAt||''}:${index}`,kind:'besluit',title:text(change.change||change.title,'Voorgestelde wijziging'),
      why:'Wacht op akkoord',due:day(change.effectiveDate),late:false,page:'wijzigingen',action:'Beoordeel'});
  });
  const review=day(portal.freshness?.reviewDate);
  if(review&&review<=today)items.push({id:`document:${review}`,kind:'controle',title:text(portal.freshness?.document,'Document nakijken'),
    why:'De reviewdatum is bereikt',due:review,late:review<today,page:'actueel-houden',action:'Kijk na'});
  for(const signal of evaluateSignals(portal.signalering?.rules,state,{authenticated:true}).filter(signal=>signal.triggered)){
    items.push({id:`signaal:${signal.id}`,kind:'signaal',title:text(signal.metric?.label,'Signaal'),
      why:signal.operator==='missing'?'De meetwaarde ontbreekt':'Je eigen grens is bereikt',due:'',late:false,page:signal.actionPage,action:'Bekijk'});
  }
  // Eerst wat te laat is, dan op datum; zonder datum achteraan.
  return items.sort((a,b)=>Number(b.late)-Number(a.late)||(a.due||'9999').localeCompare(b.due||'9999')).slice(0,20);
}

/** Tekst voor het vergrendelscherm: alleen een aantal, geen namen, bedragen of onderwerpen. */
export function pushMessage(items=[]){
  const count=items.length;if(!count)return null;
  const late=items.filter(item=>item.late).length;
  return {title:count===1?'Eén ding vraagt vandaag je aandacht':`${count} dingen vragen vandaag je aandacht`,
    body:!late?'Tik om te beginnen.':count===1?'Het is over de datum. Tik om te beginnen.':`${late===1?'Eén is':late+' zijn'} over de datum. Tik om te beginnen.`,
    count,url:'/portal-v2/?vandaag=1'};
}
