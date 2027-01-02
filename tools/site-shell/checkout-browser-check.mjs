import { serveHeavyMediaLocally } from '../ci/serve-heavy-media-locally.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const base=String(process.env.UI_VR_BASE_URL||'').replace(/\/$/,'');
if(!base)throw Error('UI_VR_BASE_URL_REQUIRED');
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  for(const path of ['/afsluiten','/en/afsluiten']){
   const page=await browser.newPage({viewport});
   await serveHeavyMediaLocally(page,{pageUrl:base,reuse:true});
   let ready=false,billingAvailable=true,createCalls=0;
   // Fixture-only API responses: never create a payment, growth event or customer record.
   await page.route('**/api/**',async route=>{
    const url=new URL(route.request().url());
    const create=url.pathname==='/api/checkout/create';
    if(create)createCalls++;
    const readiness=url.pathname==='/api/checkout/readiness';
    const result=create?{error:'billing_not_configured'}:readiness
      ?(url.searchParams.has('session_id')?{ready}:{selfServeAvailable:billingAvailable,state:billingAvailable?'ready':'blocked'})
      :{};
    await route.fulfill({status:create?503:200,contentType:'application/json',body:JSON.stringify(result)});
   });
   await page.goto(`${base}${path}?plan=pro&billing=yearly`,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>document.querySelector('#plan')?.value==='pro');
   assert.equal(await page.locator('#billingCycle').inputValue(),'yearly');
   assert.match(await page.locator('#price').textContent(),/2\.990/);
   assert.equal(await page.locator('#checkout').isVisible(),true);
   await page.waitForFunction(()=>document.querySelector('#submit')?.disabled===false);
   await page.locator('#company').fill('Checkout fixture');
   await page.locator('#email').fill('checkout-fixture@example.invalid');
   await page.locator('#form input[type="checkbox"]').check({force:true});
   await page.locator('#form').evaluate(form=>form.requestSubmit());
   await page.waitForFunction(()=>(document.querySelector('#status')?.textContent.trim().length||0)>0);
   assert.equal(await page.locator('#status').isVisible(),true);
   assert.equal(await page.locator('#submit').isDisabled(),true,'server billing_not_configured must leave checkout disabled');
   await page.goto(`${base}${path}?success=1&session_id=cs_fixture`,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>document.querySelector('#checkout')?.hidden===true);
   assert.equal(await page.locator('#checkout').isVisible(),false,'pending payment must hide the purchase grid');
   assert.equal(await page.locator('#success').isVisible(),true);
   assert.equal(await page.locator('#checkoutContinue').isVisible(),false,'query string alone cannot prove payment');
   ready=true;
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('#checkoutContinue')?.hidden===false);
   assert.equal(await page.locator('#checkoutContinue a').isVisible(),true);
   assert.equal(await page.locator('#checkout').isVisible(),false);
   // An unavailable provider must block personal input and all create attempts.
   billingAvailable=false;
   const createCountBeforeBlocked=createCalls;
   await page.goto(`${base}${path}?plan=pro&billing=yearly`,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('Online betalen is op dit moment niet beschikbaar'));
   assert.equal(await page.locator('#status').isVisible(),true);
   assert.equal(await page.locator('#submit').isDisabled(),true);
   assert.equal(await page.locator('#email').isDisabled(),true);
   assert.equal(createCalls,createCountBeforeBlocked,'blocked checkout must not contact create provider');
   await page.close();
  }
 }
 console.log('CHECKOUT_BROWSER_FIXTURES_OK desktop/mobile NL/EN; no provider purchase');
 if(existsSync('bedrijfsrisicoscan.html')) await verifyRiskScan(browser,base);
}finally{await browser.close();}

// Same existing CI browser job and artifact-upload directory. All form/API
// calls are intercepted before navigation: never contact a live lead store.
// A real PDF is emitted for independent all-page visual review; no fixture
// receipt, screenshot or generated PDF is evidence of provider storage.
async function verifyRiskScan(browser,base){
 const origin=new URL(base).origin;
 const out='.artifacts/sitewide-mobile-interactions-20261111/bedrijfsrisicoscan';
 mkdirSync(out,{recursive:true});
 const ids=['strategy','market','customers','finance','people','knowledge','process','supplier','systems','cyber','data','ai','legal','change','continuity'].flatMap(x=>[0,1,2].map(n=>`${x}-${n}`));
 const options=[0,1,2,3,'?','NVT'];
 const evidence=[],failures=[];
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  for(const lang of ['nl','en']){
   const path=(lang==='en'?'/en':'')+'/bedrijfsrisicoscan';
   const key=`${lang}-${viewport.width}`;
   const record={key,status:'FAIL',receipt:'mock-only',visualReview:'PENDING_INDEPENDENT_ALL_PAGE_REVIEW',providerEffects:'NONE'};evidence.push(record);
   const context=await browser.newContext({viewport,serviceWorkers:'block'});
   const page=await context.newPage();
   const requests=[],blocked=[],errors=[];let printCalled=0;
   page.on('pageerror',error=>errors.push(String(error.message||error)));
   await context.addInitScript(()=>{window.__riskPrintCalls=0;window.print=()=>{window.__riskPrintCalls++}});
   // Only the exact preview/local candidate may return GET assets. Map
   // canonical absolute static assets back to that candidate; no production
   // fallback. No external traffic or unmocked state-changing request.
   await context.route('**/*',async route=>{
    const request=route.request(),u=new URL(request.url()),method=request.method();
    if(method==='POST'&&u.pathname==='/api/bedrijfsrisicoscan-rapport'&&u.origin===origin){
     const body=request.postDataJSON();requests.push(body);
     const status=requests.length===1?503:200;
     const result=requests.length===1?{ok:false,error:'FIXTURE_STORAGE_UNAVAILABLE'}:requests.length===2?{reportReady:true}:{ok:true,reportReady:true,requestId:'synthetic-fixture-only',reportVersion:'risk-scan-v1',emailVerified:false,delivery:'download'};
     await route.fulfill({status,contentType:'application/json',body:JSON.stringify(result)});return;
    }
    if(!['GET','HEAD'].includes(method)||u.pathname.startsWith('/api/')||request.resourceType()==='media'){
     blocked.push(`${method} ${u.pathname}`);await route.abort();return;
    }
    const canonicalAsset=u.origin==='https://www.bedrijfsgeheugen.nl'&&u.pathname.startsWith('/assets/');
    if(u.origin!==origin&&!canonicalAsset){await route.abort();return;}
    // Do not follow redirects behind the interceptor. Browser navigation is
    // separately asserted to remain on the exact candidate origin/path.
    const response=await route.fetch({url:`${origin}${u.pathname}${u.search}`,maxRedirects:0,timeout:30000});
    await route.fulfill({response});
   });
   try{
    await page.goto(`${base}${path}`,{waitUntil:'domcontentloaded',timeout:45000});
    assert.equal(new URL(page.url()).origin,origin);assert.equal(new URL(page.url()).pathname,path);
    assert.equal(await page.locator('html').getAttribute('lang').then(x=>x.startsWith(lang)),true);
    const deny=page.locator('#bgCookieDeny');if(await deny.isVisible())await deny.click();
    const next=page.locator('#risk-scan #next');await page.waitForFunction(()=>document.querySelectorAll('#questions fieldset').length===3);
    await next.click();await page.waitForFunction(()=>document.activeElement?.type==='radio');
    assert.match(await page.locator('#quizError').textContent(),lang==='nl'?/Beantwoord alle drie/:/Answer all three/);
    // A real keyboard selection participates in the first answer group.
    await page.keyboard.press('Space');assert.equal(await page.locator('#questions fieldset').first().locator('input').first().isChecked(),true);
    await page.screenshot({path:join(out,`${key}-scan.png`),fullPage:false});
    const answered=[];
    for(let i=0;i<15;i++){
     const groups=page.locator('#questions fieldset');assert.equal(await groups.count(),3);
     for(let j=0;j<3;j++){const v=options[(i+j)%6];const radio=groups.nth(j).locator('input').nth((i+j)%6);assert.equal(await radio.getAttribute('name'),ids[i*3+j]);await radio.check();answered.push({id:ids[i*3+j],value:v});}
     await next.click();
    }
    const known=answered.filter(a=>typeof a.value==='number'),excluded=answered.filter(a=>a.value==='NVT').length;
    const score=Math.round(100*(1-known.reduce((n,a)=>n+a.value,0)/known.length/3)),coverage=Math.round(known.length/(45-excluded)*100);
    assert.equal(await page.locator('#result').isVisible(),true);assert.equal(await page.locator('#report').isVisible(),false);
    assert.match(await page.locator('#stats').innerText(),new RegExp(`${score}/100`));assert.match(await page.locator('#stats').innerText(),new RegExp(`${coverage}%`));
    assert.equal(requests.length,0);assert.equal(await page.locator('#marketing').isChecked(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${key} result overflows viewport`);
    await page.screenshot({path:join(out,`${key}-result.png`),fullPage:false});
    await page.locator('#submit').click();assert.equal(requests.length,0);
    await page.locator('#email').fill('risk-ci-fixture@example.invalid');await page.locator('#submit').click();assert.equal(requests.length,0,'email alone may not submit');
    await page.locator('#requested').check();
    for(let attempt=1;attempt<=2;attempt++){
     await page.locator('#submit').click();await page.waitForFunction(({n})=>document.querySelector('#submit')?.disabled===false&&document.querySelector('#sendStatus')?.className.includes('error'),{n:attempt});
     assert.equal(requests.length,attempt);assert.equal(await page.locator('#report').isVisible(),false,`${key}: failed/malformed receipt unlocked report`);
    }
    await page.locator('#submit').click();await page.locator('#reportTitle').waitFor({state:'visible'});assert.equal(requests.length,3);
    assert.equal(new Set(requests.map(r=>r.submissionKey)).size,1,'idempotency key changed on retry');
    for(const r of requests){assert.deepEqual(r.answers,answered);assert.equal(r.reportRequested,true);assert.equal(r.marketingOptIn,false);assert.equal(r.email,'risk-ci-fixture@example.invalid');}
    const report=page.locator('#reportbody');assert.equal(await report.locator('.paper.cover').count(),1);assert.equal(await report.locator('.paper.back').count(),1);assert.equal(await report.locator('.report-row').count(),18);
    assert.doesNotMatch(await report.innerText(),/risk-ci-fixture@example\.invalid/);assert.doesNotMatch(page.url(),/example\.invalid/);
    await page.waitForFunction(()=>{const img=document.querySelector('.back-device img');return img?.complete&&img.naturalWidth===1500&&img.naturalHeight===1014});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${key} report overflows viewport`);
    const back=report.locator('.paper.back');const backText=await back.innerText();
    for(const value of ['20 + 8','45','86','€ 99','€ 299','€ 749','€ 701'])assert.ok(backText.includes(value),`${key} missing ${value}`);
    assert.match(backText,lang==='nl'?/scenario’s/:/scenarios/);assert.match(backText,lang==='nl'?/geen live klantdata/:/no live customer data/);
    await page.locator('#print').click();printCalled=await page.evaluate(()=>window.__riskPrintCalls);assert.equal(printCalled,1);
    await back.screenshot({path:join(out,`${key}-back-screen.png`)});
    // A4 printable area with 12mm margins: 186×273mm, at 96 CSS dpi.
    // Browser print media geometry is tested before generating real PDF bytes.
    await page.emulateMedia({media:'print'});await page.setViewportSize({width:703,height:1032});await page.evaluate(()=>document.fonts.ready);
    const printState=await page.evaluate(()=>{
     const visible=el=>!!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
     const ancestors=[];let el=document.querySelector('#reportbody .paper.cover');while(el){const cs=getComputedStyle(el);ancestors.push({tag:el.tagName,id:el.id,display:cs.display,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height});el=el.parentElement;}
     return {styleReady:document.getElementById('bg-risk-report-print-layout')?.media==='print',cover:visible(document.querySelector('#reportbody .paper.cover')),back:visible(document.querySelector('#reportbody .paper.back')),input:visible(document.querySelector('#risk-scan .risk-input')),controls:visible(document.querySelector('#printControls')),chrome:[...document.querySelectorAll('body > header,body > footer')].some(visible),ancestors};
    });
    record.printState=printState;
    assert.ok(printState.styleReady&&printState.cover&&printState.back&&!printState.input&&!printState.controls&&!printState.chrome,`${key} print layout is hidden or contains non-report UI: ${JSON.stringify(printState)}`);
    const geometry=await page.evaluate(()=>Object.fromEntries(['cover','back'].map(name=>{const el=document.querySelector(`.paper.${name}`);return[name,{height:Math.max(el.offsetHeight,el.scrollHeight),width:Math.max(el.offsetWidth,el.scrollWidth)}]})));
    record.geometry=geometry;console.log(`RISK_SCAN_PRINT_GEOMETRY ${key} ${JSON.stringify(geometry)}`);
    // Measure both branded pages and preserve available PDF/screenshots even when an A4 gate fails.
    const geometryFailures=[];
    for(const [name,g] of Object.entries(geometry)){
     try{assert.ok(g.height>0&&g.width>0&&g.height<=1034&&g.width<=705,`${key} ${name} does not fit one printable A4 page: ${JSON.stringify(g)}`);}catch(error){geometryFailures.push(String(error.message||error));}
    }
    record.geometryFailures=geometryFailures;
    await page.locator('.paper.cover').screenshot({path:join(out,`${key}-cover-print.png`)});await back.screenshot({path:join(out,`${key}-back-print.png`)});
    const pdfPath=join(out,`${key}.pdf`),pdf=await page.pdf({path:pdfPath,format:'A4',printBackground:true,preferCSSPageSize:true});
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
    record.pages=pages;assert.ok(pages>=3&&pages<=18,`${key} PDF page objects=${pages}`);
    // Use already present Poppler only, never install a new dependency. In
    // its absence the actual PDF and print screenshots remain mandatory
    // manual independent visual review artifacts; do not mark pixels green.
    const extracted=spawnSync('pdftotext',['-layout',pdfPath,'-'],{encoding:'utf8'});
    let actualPageText='REVIEW_REQUIRED_TOOL_ABSENT',raster='REVIEW_REQUIRED_TOOL_ABSENT';
    if(!extracted.error){assert.equal(extracted.status,0,extracted.stderr);const textPages=extracted.stdout.split('\f').filter(x=>x.trim());assert.equal(textPages.length,pages);const last=textPages.at(-1).replace(/\s+/g,' ');assert.match(last,lang==='nl'?/Waakt over je bedrijf[.]/:/Watches over your business[.]/);assert.match(last,/€\s*701/);assert.match(last,lang==='nl'?/30 dagen gratis/:/30 days/);assert.match(last,lang==='nl'?/scenario’s/:/scenarios/);assert.doesNotMatch(extracted.stdout,/risk-ci-fixture@example\.invalid/);actualPageText='PASS_ALL_PAGES_LAST_PAGE_COMPLETE';}
    const render=spawnSync('pdftoppm',['-r','96','-png',pdfPath,join(out,`${key}-pdf-page`)],{encoding:'utf8'});
    if(!render.error){assert.equal(render.status,0,render.stderr);assert.equal(readdirSync(out).filter(f=>f.startsWith(`${key}-pdf-page-`)&&f.endsWith('.png')).length,pages);raster='ACTUAL_PDF_PAGES_RENDERED_REVIEW_REQUIRED';}
    Object.assign(record,{score,coverage,pages,geometry,actualPageText,raster,blockedNonTargetRequests:blocked.length});
    assert.deepEqual(errors,[],`${key} uncaught browser errors`);
    assert.equal(geometryFailures.length,0,geometryFailures.join(' | '));
    record.status='PASS';
    console.log(`RISK_SCAN_BROWSER_FIXTURE_OK ${key}; ${pages} real PDF pages; ${actualPageText}; ${raster}; no real provider`);
   }catch(error){record.error=String(error.message||error);failures.push(`${key}: ${record.error}`);console.error(`RISK_SCAN_BROWSER_FIXTURE_FAIL ${key}: ${record.error}`);await page.screenshot({path:join(out,`${key}-FAIL.png`),fullPage:false}).catch(()=>{});}
   finally{writeFileSync(join(out,'report.json'),JSON.stringify(evidence,null,2)+'\n');await context.close();}
  }
 }
 assert.equal(evidence.length,4);
 assert.equal(failures.length,0,`RISK_SCAN_BROWSER_FIXTURES_FAILED ${failures.length}/4: ${failures.join(' | ')}`);
 assert.ok(evidence.every(record=>record.status==='PASS'));
 console.log('RISK_SCAN_BROWSER_FIXTURES_OK NL/EN desktop/mobile; actual PDF artifacts; independent visual/provider gates remain separate');
}
