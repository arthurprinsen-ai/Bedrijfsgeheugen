import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {storeLinkedInDocument as store,LINKEDIN_DOCUMENT_BUCKET as bucket} from '../supabase/functions/_shared/linkedin-document-media.mjs';
import {renderApprovedLinkedInDocument as render,LINKEDIN_DOCUMENT_MAX_BYTES} from '../supabase/functions/_shared/linkedin-document-render.mjs';

// The last bucket statement in the migrations decides what production accepts.
const buckets={};
for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()){
 const sql=readFileSync('supabase/migrations/'+file,'utf8');
 for(const m of sql.matchAll(/values\s*\('([a-z-]+)',\s*'[a-z-]+',\s*true,\s*(\d+),\s*array\[([^\]]+)\]/g))
  buckets[m[1]]={size:Number(m[2]),types:m[3].replace(/'/g,'').split(',').map(x=>x.trim())};
}
test('every fixed upload in the functions uses a type that its bucket accepts',()=>{
 assert.deepEqual(buckets[bucket],{size:LINKEDIN_DOCUMENT_MAX_BYTES,types:['application/pdf']});
 assert.ok(buckets.media.types.includes('image/png'));
 assert.ok(!buckets.media.types.includes('application/pdf'));
 const publisher=readFileSync('supabase/functions/powerhouse-social-publisher/index.ts','utf8');
 assert.doesNotMatch(publisher,/storage\.from\('media'\)/);
});
const bytes=new TextEncoder().encode('%PDF-1.7\n'+'0'.repeat(200)+'\n%%EOF');
const sha=createHash('sha256').update(bytes).digest('hex');
const setup=(error,body)=>({sha,bytes,storageBase:'https://example.supabase.co',
 storage:{from:name=>({upload:async(path,_b,o)=>{assert.deepEqual([name,path,o.upsert,o.contentType],['linkedin-documents',sha+'.pdf',false,'application/pdf']);return {error};}})},
 fetchFile:async()=>body?new Response(body,{headers:{'content-type':'application/pdf'}}):new Response('',{status:400})});
test('a refused upload reports the reason; an identical existing file is fine',async()=>{
 await assert.rejects(store(setup({message:'mime type application/pdf is not supported'},null)),/ASSET_STORE_FAILED:mime type application\/pdf is not supported/);
 await assert.rejects(store(setup(null,new TextEncoder().encode('%PDF-1.7 different'))),/ASSET_STORE_FAILED$/);
 await store(setup({message:'The resource already exists'},bytes));
 await store(setup(null,bytes));
});
const fakePdf=pages=>({StandardFonts:{Helvetica:'r',HelveticaBold:'b'},rgb:()=>null,PDFDocument:{create:async()=>({
 embedFont:async()=>({widthOfTextAtSize:(t,s)=>t.length*s*0.5,encodeText(){}}),
 setTitle(){},setSubject(){},setCreator(){},setProducer(){},setCreationDate(){},setModificationDate(){},
 addPage(){const page={text:[],drawRectangle(){},drawText(t){page.text.push(t);}};pages.push(page);return page;},
 getPageCount:()=>pages.length,save:async()=>new Uint8Array(200)})}});
test('a link-only paragraph closes the previous page on one line and no copy is lost',async()=>{
 const pages=[],link='https://www.bedrijfsgeheugen.nl/g/li-company-20261229';
 const body=['Opening.','Een gedachte.',link,'Afsluiting.'].join('\n\n');
 const result=await render({body,runDate:'2026-12-29',channel:'linkedin_company',pdfLib:fakePdf(pages)});
 assert.equal(result.page_count,3);
 assert.deepEqual(pages[1].text,['Een gedachte.',link,'2 / 3']);
 const text=pages.flatMap(p=>p.text.slice(0,-1)).join('');
 assert.equal(text.replace(/\s/g,''),body.replace(/\s/g,''));
});
