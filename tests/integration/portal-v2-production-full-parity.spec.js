import { test, expect } from '@playwright/test';
import { requirePortalReadbackResponse } from './portal-v2-readback-security-challenge.mjs';
import { LEGACY_PARITY_ITEMS, GLOBAL_PARITY_CAPABILITIES } from '../../portal-v2/parity-manifest.js';
import { getCapabilityContract } from '../../portal-v2/capability-contracts.js';
import { isProtectedTrustPage } from '../../portal-v2/page-shell.js';

const BASE_URL=process.env.PRODUCTION_URL||process.env.PREVIEW_URL||'https://www.bedrijfsgeheugen.nl';
// The 28-page sweep and the three phone widths run on a byte-checked copy of the published source
// when CI provides one (tools/ci/portal-exact-source-copy.sh). All other tests stay on production.
const SWEEP_URL=process.env.PORTAL_EXACT_COPY_URL||BASE_URL;
const uniquePages=[...new Set(LEGACY_PARITY_ITEMS.flatMap(item=>item.v2Pages))];
const PAGE_LOAD_PAUSE_MS=SWEEP_URL===BASE_URL?2_500:0;
const PHONE_VIEWPORTS=[[320,720],[390,844],[430,932]];

const CAPABILITY_PROBES=Object.freeze({
 overzicht:{pageId:'overzicht',path:'portal.profile.maturity.sturing',value:5},
 profiel:{pageId:'profiel',path:'portal.profile.employees',value:31},
 dataai:{pageId:'data-ai',path:'portal.dataAi.maturity',value:4},
 aiscan:{pageId:'ai-scan',path:'portal.aiScan.hourlyRate',value:91},
 invoeren:{pageId:'gegevens-invullen',path:'portal.metrics.revenue',value:4321},
 antwoorden:{pageId:'ingevulde-gegevens',path:'portal.profile.hourlyCost',value:73},
 business:{pageId:'businesscase',path:'portal.businessCase.target',value:5},
 cijfers:{pageId:'cijfers-maatstaven',path:'portal.metrics.nps',value:37},
 waarde:{pageId:'waarde-financiering',path:'portal.valueFinance.multiple',value:6.2},
 mensen:{pageId:'mensen',path:'portal.people.absence',value:3.4},
 branche:{pageId:'branche-markt',path:'portal.market.industry',value:'productie-parity-probe'},
 onderzoek:{pageId:'onderzoek',path:'portal.research.filter',value:'productie-parity-probe'},
 beleid:{pageId:'compliance-governance',path:'portal.compliance.policies.0',value:'vastgesteld'},
 aicap:{pageId:'ai-capabilities',path:'portal.aiCapabilities.0',value:4},
 strategie:{pageId:'strategie-naar-maandagochtend',path:'portal.strategy.horizon',value:'6 maanden'},
 canvassen:{pageId:'canvassen',path:'portal.canvases.bmc.answer',value:'productie-parity-probe'},
 eindconclusie:{pageId:'eindconclusie',path:'portal.finalConclusion.text',value:'productie-parity-probe'},
 dd:{pageId:'due-diligence',path:'portal.dueDiligence.findings',value:[{area:'Parity',finding:'productie-parity-probe',evidence:'runtime',materiality:1,redFlag:false,owner:'test'}]},
 dna:{pageId:'strategy-dna',path:'portal.strategy.dna.ambitie',value:'productie-parity-probe'},
 bijhouden:{pageId:'actueel-houden',path:'portal.freshness.what',value:'productie-parity-probe'},
 wijzigingen:{pageId:'wijzigingen',path:'portal.changes.toTasks.theme',value:'productie-parity-probe'},
 advies:{pageId:'advies',path:'portal.advice.modelFilter',value:'productie-parity-probe'},
 offerte:{pageId:'offerte',path:'portal.offer.scope',value:'productie-parity-probe'},
 roadmap:{pageId:'roadmap',path:'portal.roadmap.draft.title',value:'productie-parity-probe'},
 uitvoering:{pageId:'uitvoeringsladder',path:'portal.execution.completed.mensen.0',value:true}
});

async function hideNetlifyChrome(page){
 await page.route('**/cdp/**',route=>route.abort());
 await page.addInitScript(()=>{const style=document.createElement('style');style.textContent='iframe[title="Netlify Drawer"],[data-netlify-deploy-id]{display:none!important;pointer-events:none!important}';const attach=()=>document.documentElement?.appendChild(style);if(document.documentElement)attach();else document.addEventListener('DOMContentLoaded',attach,{once:true});});
}

async function bootDemo(page,width=1440,height=1000,baseUrl=BASE_URL){
 await page.setViewportSize({width,height});
 const retryableStatuses=new Set([408,425,429,500,502,503,504]);
 let lastError;
 for(let attempt=1;attempt<=3;attempt++){
  // Test the original canonical V2 demo entry, not a redirecting legacy alias.
  // Repeated 301 redirects from /klantportaal can overlap after transient retries.
  const response=await page.goto(`${baseUrl}/portaal/demo?klant=demoAI&bg_full_parity=${Date.now()}-${attempt}`,{waitUntil:'domcontentloaded',timeout:45_000});
  const status=response?.status()??null;
  if(Number.isInteger(status)&&status>=200&&status<400){
   await page.waitForFunction(()=>Boolean(document.querySelector('.app'))&&Boolean(globalThis.__BG_PORTAL_DOMAIN_STATE__?.initialized?.()),{timeout:30_000});
   return;
  }
  lastError=new Error(`demoAI preview readback HTTP ${status??'no response'} (attempt ${attempt}/3): ${baseUrl}`);
  if(!retryableStatuses.has(status))await requirePortalReadbackResponse(response,'demoAI');
  if(attempt<3)await page.waitForTimeout(attempt*1500);
 }
 throw lastError;
}

async function gotoPortalPage(page,pageId){
 let lastError=null;
 for(let attempt=1;attempt<=2;attempt++){
  let response;
  try{
   response=await page.goto(`${SWEEP_URL}/portal-v2/?page=${encodeURIComponent(pageId)}&bg_full_parity=${Date.now()}-${attempt}`,{waitUntil:'commit',timeout:45_000});
  }catch(error){
   lastError=error;
   if(attempt<2) await page.waitForTimeout(750);
   continue;
  }
  // A provider denial is evidence, not a navigation exception to retry.
  await requirePortalReadbackResponse(response,pageId);
  await page.waitForLoadState('domcontentloaded',{timeout:30_000}).catch(()=>{});
  return response;
 }
 throw lastError;
}

async function openNative(page,pageId){
 await page.evaluate(async id=>{const module=await import('/portal-v2/page-shell.js');module.openPortalPage(id);},pageId);
 if(pageId==='overzicht')return;
 const view=page.locator('#portalView');
 if(isProtectedTrustPage(pageId)){
  await expect(view,`${pageId} must fail closed without authenticated tenant access`).not.toHaveAttribute('data-page-id',pageId);
  return;
 }
 await expect(view,`${pageId} must open in native V2 view`).toHaveAttribute('data-page-id',pageId,{timeout:10_000});
 await expect(view).toHaveAttribute('aria-hidden','false');
 await expect(view.locator('h1,h2,h3').first(),`${pageId} needs visible native content`).toBeVisible();
}

async function readPaths(page,entries){
 return page.evaluate(items=>Object.fromEntries(items.map(([id,path])=>[id,globalThis.__BG_PORTAL_DOMAIN_STATE__?.get?.(path)])),entries);
}

test('all protected legacy workspaces render natively without legacy portal traffic',async({page})=>{
 test.setTimeout(240_000);
 const legacyRequests=[];const pageErrors=[];
 page.on('request',request=>{const url=request.url();if(url.includes('/klantportaal')||url.includes('/portal-next/'))legacyRequests.push(url)});
 page.on('pageerror',error=>pageErrors.push(error.message));
 for(const pageId of uniquePages){
  // One visitor-like page load at a time: 28 back-to-back loads are an avoidable burst on production.
  // A 403 still fails the test; nothing is retried, disguised or bypassed.
  await page.waitForTimeout(PAGE_LOAD_PAUSE_MS);
  await gotoPortalPage(page,pageId);
  const view=page.locator('#portalView');
  if(pageId==='overzicht'){
   await expect(page.getByText('Alle onderdelen van je ondernemingssturing',{exact:true}),'overzicht must remain the canonical dashboard').toBeAttached();
   await expect(page.locator('[data-bg-portal-daily-steering="v1"]')).toBeAttached();
   await expect(view).toHaveAttribute('aria-hidden','true');
  }else if(isProtectedTrustPage(pageId)){
   await expect(view,`${pageId} must fail closed in anonymous readback`).not.toHaveAttribute('data-page-id',pageId);
  }else{
   await expect(view,`${pageId} must open in native V2 view`).toHaveAttribute('data-page-id',pageId,{timeout:10_000});
   await expect(view).toHaveAttribute('aria-hidden','false');
   await expect(view.locator('h1,h2,h3').first(),`${pageId} needs visible native content`).toBeVisible();
  }
  await expect(page.locator('iframe[src*="/klantportaal"],iframe[src*="/portal-next/"]')).toHaveCount(0);
  await expect(page.locator('a[href*="/klantportaal"],a[href*="/portal-next/"]')).toHaveCount(0);
 }
 expect(legacyRequests,'no protected route may request an old portal runtime').toEqual([]);
 expect(pageErrors,'protected V2 routes must have no uncaught browser errors').toEqual([]);
});

test('all 24 protected capabilities honor the declared 320, 390 and 430 mobile browser contract',async({page})=>{
 test.setTimeout(240_000);
 await hideNetlifyChrome(page);
 for(const [width,height] of PHONE_VIEWPORTS){
  await bootDemo(page,width,height,SWEEP_URL);
  for(const item of LEGACY_PARITY_ITEMS){
   const contract=getCapabilityContract(item.v2Pages[0]);
   expect(contract?.browserContract?.mobileWidths,`${item.legacyId} mobile contract`).toEqual([320,390,430]);
   const pageId=item.v2Pages[0];
   if(pageId!=='overzicht')await openNative(page,pageId);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   expect(overflow,`${item.legacyId}@${width} must not overflow`).toBeLessThanOrEqual(1);
   const root=pageId==='overzicht'?page.locator('.app'):page.locator('#portalView');
   await expect(root,`${item.legacyId}@${width} must remain visible`).toBeVisible();
  }
 }
});

test('all 24 protected capability state paths survive demo save and native reopen in the same hydrated session',async({page})=>{
 test.setTimeout(240_000);
 await hideNetlifyChrome(page);
 await bootDemo(page);
 const probeEntries=LEGACY_PARITY_ITEMS.map(item=>{
  const probe=CAPABILITY_PROBES[item.legacyId];
  expect(probe,`${item.legacyId} must own an aggregate edit/reopen probe`).toBeTruthy();
  const contract=getCapabilityContract(probe.pageId);
  expect(contract?.browserContract?.editAndReopen,`${item.legacyId} edit/reopen contract`).toBe(true);
  expect(contract?.browserContract?.requiresPersistenceProof,`${item.legacyId} server persistence is proven separately`).toBe(true);
  return [item.legacyId,probe.path,probe.value,probe.pageId];
 });
 const originalState=await page.evaluate(()=>structuredClone(globalThis.__BG_PORTAL_DOMAIN_STATE__.get()));
 try{
  await page.evaluate(async entries=>{
   const state=globalThis.__BG_PORTAL_DOMAIN_STATE__;
   for(const [,path,value] of entries)state.set(path,value);
   await state.flush();
   if(state.status()!=='saved')throw new Error(`DEMO_SAVE_NOT_CONFIRMED:${state.status()}`);
  },probeEntries);

  const persisted=await readPaths(page,probeEntries.map(([id,path])=>[id,path]));
  for(const [id,,value,pageId] of probeEntries){
   expect(persisted[id],`${id} must remain in the hydrated demo state after save`).toEqual(value);
   await openNative(page,pageId);
   const reopened=await page.evaluate(path=>globalThis.__BG_PORTAL_DOMAIN_STATE__?.get?.(path),CAPABILITY_PROBES[id].path);
   expect(reopened,`${id} must survive native page reopen in-session`).toEqual(value);
  }
 } finally {
  await page.evaluate(async original=>{
   const state=globalThis.__BG_PORTAL_DOMAIN_STATE__;
   state.set('',original);
   await state.flush();
   if(state.status()!=='saved')throw new Error(`DEMO_RESTORE_NOT_CONFIRMED:${state.status()}`);
  },originalState);
  const restored=await page.evaluate(()=>globalThis.__BG_PORTAL_DOMAIN_STATE__.get());
  expect(restored,'demoAI state must be restored before the browser proof ends').toEqual(originalState);
 }
});

test('all global capabilities are native, mobile-safe and fail closed without auth',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const response=await page.goto(`${BASE_URL}/portal-v2/?bg_global_parity=${Date.now()}`,{waitUntil:'domcontentloaded',timeout:45_000});
 await requirePortalReadbackResponse(response,'global-capabilities');
 // One canonical mobile More control replaces the old duplicated hamburger.
 // Test actual user navigation, 44px touch, router and original global actions.
 const menu=page.locator('[data-portal-mobile-primary] [data-mobile-primary-target="hub:portal"]');
 await expect(menu).toBeVisible();
 const menuBox=await menu.boundingBox();expect(menuBox?.height||0,'mobile More touch target').toBeGreaterThanOrEqual(44);
 await expect(page.locator('[data-mobile-nav]')).toHaveCount(0);
 await menu.click();
 await expect(page.locator('#allPages')).toHaveAttribute('data-hub','portal');
 await expect(page.locator('#allPages')).toBeVisible();
 const expected=['export','import','print-permission','feedback','customer-branding','identity-login-logout'];
 await expect(page.locator('#portalFullMenuToggle')).not.toBeVisible();
 await expect(page.locator('#allPages .group')).not.toHaveCount(0);
 await expect(page.locator('[data-mobile-global-actions]')).toBeVisible();
 for(const capability of expected){
  const control=page.locator(`[data-mobile-capability="${capability}"]`).first();
  await expect(control,`${capability} must be reachable from More`).toBeVisible();
  const box=await control.boundingBox();expect(box?.height||0,`${capability} touch target`).toBeGreaterThanOrEqual(44);
 }
 await expect(page.locator('[data-capability="identity-login-logout"]')).toBeAttached();
 await page.locator('[data-mobile-capability="feedback"]').click();
 await expect(page.locator('[data-mobile-global-status]')).toContainText('Log in om deze actie veilig uit te voeren.');
 await expect(page.locator('.v2actiondialog')).not.toHaveAttribute('open','');
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow,'global controls must not cause horizontal overflow').toBeLessThanOrEqual(1);
 expect(GLOBAL_PARITY_CAPABILITIES.every(item=>item.status==='proven')).toBe(true);
});
