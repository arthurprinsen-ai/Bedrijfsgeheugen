import {parse} from 'parse5';
import {customerLanguage,isCustomerMeta,isCustomerAttribute} from '../../assets/customer-language.mjs';
const skip=new Set(['style','script','code','pre','textarea','kbd','samp']);
const escText=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr=s=>escText(s).replace(/"/g,'&quot;');
const attrs=n=>Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
export const isPublicWebsitePath=path=>!/(?:^|\/)\./.test(path)&&!/(?:^|\/)(?:portal(?:-next|-v2)?|intern|admin)(?:\/|\.html$)/i.test(path)&&!/(?:^|\/)(?:cms|klantportaal|klantenportaal|admin)(?:[.-]|\/|$)/i.test(path);
const jsonKeys=new Set(['name','headline','alternativeHeadline','description','articleBody','abstract','keywords','alternateName','caption','text']);
function jsonCopy(value,locale,route){
  if(Array.isArray(value))return value.map(v=>jsonCopy(v,locale,route));
  if(!value||typeof value!=='object')return value;
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,jsonKeys.has(k)&&typeof v==='string'?customerLanguage(v,locale,route):jsonCopy(v,locale,route)]));
}
export function normalizeCustomerHtml(html,locale='nl',route=''){
  const edits=[];
  const edit=(loc,value)=>{if(loc)edits.push([loc.startOffset,loc.endOffset,value]);};
  function visit(n){
    if(n.tagName==='script'){
      if(attrs(n).type==='application/ld+json'){
        const node=n.childNodes?.[0]; const raw=node?.value;
        if(raw){try{const before=JSON.parse(raw);const after=jsonCopy(before,locale,route);if(JSON.stringify(before)!==JSON.stringify(after))edit(node.sourceCodeLocation,JSON.stringify(after).replace(/</g,'\\u003c'));}catch{/* Existing SEO gate handles malformed structured data. */}}
      }return;
    }
    if(skip.has(n.tagName))return;
    if(n.nodeName==='#text'){
      const next=customerLanguage(n.value,locale,route);if(next!==n.value)edit(n.sourceCodeLocation,escText(next));
    }
    const a=attrs(n);
    for(const {name,value} of n.attrs||[]){
      if(!isCustomerAttribute(name,n.tagName)&&!(n.tagName==='meta'&&name==='content'&&isCustomerMeta(a.property||a.name)))continue;
      const next=customerLanguage(value,locale,route);if(next!==value)edit(n.sourceCodeLocation?.attrs?.[name],`${name}="${escAttr(next)}"`);
    }
    for(const child of n.childNodes||[])visit(child);
    if(n.content)visit(n.content);
  }
  visit(parse(html,{sourceCodeLocationInfo:true}));
  let out=html;for(const [start,end,value] of edits.sort((a,b)=>b[0]-a[0]))out=out.slice(0,start)+value+out.slice(end);
  return out;
}
