const { test, expect } = require('@playwright/test');

test.describe.configure({ timeout: 120000 });

test('demoAI stays compact after asynchronous Portal V2 hydration', async ({ page }) => {
  const preview = process.env.PREVIEW_URL;
  if (!preview) throw new Error('PREVIEW_URL is required');
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || String(error)));

  // A connection that breaks before any response is retried once. Every HTTP answer, a 403 included, is final.
  const open = () => page.goto(`${preview}/klantportaal?klant=demoAI&bg_live=${Date.now()}`, {
    waitUntil: 'domcontentloaded', timeout: 45000
  });
  const response = await open().catch(async error => {
    if (!/net::ERR_(SSL_PROTOCOL_ERROR|CONNECTION_|TIMED_OUT|NETWORK_CHANGED)/.test(String(error))) throw error;
    await page.waitForTimeout(3000);
    return open();
  });
  expect(response).not.toBeNull();
  expect(response.status()).toBeLessThan(400);
  await page.waitForSelector('.app');
  await page.waitForSelector('.v2utilities', { state: 'attached' });
  await page.waitForTimeout(1800);

  // Preserve the fully hydrated browser state on every run, including failures.
  await page.screenshot({ path: 'artifacts/portal-v2-mobile-overview-demoai.png', fullPage: true });

  // Original mobile UX is a single task-oriented four-tab dock. Verify the
  // real "Meer" control instead of the intentionally hidden legacy hamburger.
  const mobileMore=page.locator('[data-portal-mobile-primary] [data-mobile-primary-target="hub:portal"]');
  await expect(mobileMore).toBeVisible();
  const moreBox=await mobileMore.boundingBox();
  expect(moreBox?.height||0,'mobile Meer needs >=44px touch target').toBeGreaterThanOrEqual(44);
  await expect(page.locator('#portalFullMenuToggle')).toBeHidden();
  await mobileMore.click();
  await expect(page.locator('#allPages')).toBeVisible();
  await expect(page.locator('#allPages')).toHaveAttribute('data-hub','portal');
  await expect(mobileMore).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('#closePages')).toBeFocused();
  await expect(page.locator('.app')).toHaveJSProperty('inert',true);
  // Shift+Tab from the first menu action wraps to the last menu action,
  // rather than letting keyboard users reach the hidden customer dashboard.
  const lastMenuAction=page.locator('#allPages .groups button:visible').last();
  await page.keyboard.press('Shift+Tab');
  await expect(lastMenuAction).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#closePages')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#allPages')).toBeHidden();
  await expect(mobileMore).toBeFocused();
  await expect(mobileMore).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('.app')).toHaveJSProperty('inert',false);

  // Dismissing More preserves the previous canonical content route.
  await page.evaluate(()=>{
    // Call the real delegated navigation handler already bound by app.js.
    // Importing a query-less router path would create a different module than
    // app.js's query-pinned router, and cannot open the real UI.
    const roadmap=document.querySelector('.sidebar .nav [data-nav-target="roadmap"]');
    if(!roadmap)throw new Error('CANONICAL_ROADMAP_TRIGGER_MISSING');
    roadmap.click();
  });
  const previousUrl=page.url();
  await page.evaluate(()=>{
    const more=document.querySelector('[data-mobile-primary-target="hub:portal"]');
    if(!more)throw new Error('CANONICAL_MORE_TRIGGER_MISSING');
    more.click();
  });
  await expect(page.locator('#allPages')).toBeVisible();
  await expect(page.locator('#portalView')).toHaveAttribute('aria-hidden','true');
  await page.locator('#closePages').click();
  await expect(page.locator('#allPages')).toBeHidden();
  await expect(page).toHaveURL(previousUrl);
  await expect(page.locator('.mobilebar')).toHaveCount(0);
  await expect(page.locator('.v2utilities')).toBeHidden();
  await expect(page.locator('.v2globalstatus')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeHidden();

  const searchGeometry = await page.locator('.searchrow > *').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    return { x:r.x, y:r.y, width:r.width, height:r.height };
  }).filter(item => item.width > 0 && item.height > 0));
  expect(searchGeometry).toHaveLength(4);
  expect(Math.max(...searchGeometry.map(x => x.y)) - Math.min(...searchGeometry.map(x => x.y))).toBeLessThanOrEqual(2);
  expect(searchGeometry[0].width).toBeGreaterThan(180);
  expect(searchGeometry.slice(1).every(item => item.width >= 40 && item.width <= 48 && item.height >= 40 && item.height <= 48)).toBeTruthy();

  const topbarHeight = await page.locator('.topbar').evaluate(node => node.getBoundingClientRect().height);
  expect(topbarHeight).toBeLessThan(260);

  const actionGeometry = await page.locator('.actionrow > .smallbtn').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    return { width:r.width, height:r.height };
  }).filter(item => item.width > 0 && item.height > 0));
  expect(actionGeometry).toHaveLength(1);
  expect(actionGeometry[0].height).toBeGreaterThanOrEqual(40);
  expect(actionGeometry[0].height).toBeLessThanOrEqual(48);

  // De periodekeuze had geen enkele afnemer en stond vast op 2025: geen bediening die niets doet.
  await expect(page.locator('#portalPeriod')).toHaveCount(0);

  // The authenticated/customer cockpit may intentionally replace the static KPI strip.
  // The regression contract is layout stability, not preservation of pre-hydration demo content.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

// Learning 2 jan 2027: documentElement.scrollWidth bleef 0 terwijl elke detailpagina rechts werd afgekapt,
// omdat het paneel zelf de overloop verbergt. Meet daarom de elementen, niet alleen het document.
test('detail pages fit the phone and nothing floats over them', async ({ page }) => {
  const preview = process.env.PREVIEW_URL;
  if (!preview) throw new Error('PREVIEW_URL is required');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${preview}/klantportaal?klant=demoAI&bg_fit=${Date.now()}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => Boolean(globalThis.__BG_PORTAL_DOMAIN_STATE__?.initialized?.()), undefined, { timeout: 30000 });
  for (const id of ['actieve-acties', 'roadmap', 'koppelingen', 'outcomes-evidence', 'businesscase']) {
    await page.evaluate(async pageId => { (await import('/portal-v2/page-shell.js')).openPortalPage(pageId); }, id);
    await expect(page.locator('#portalView.open')).toBeVisible();
    await expect(page.locator('#pvNative > *').first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const scrolls = node => { for (let p = node.parentElement; p && p.id !== 'pvNative'; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
      return [...document.querySelectorAll('#pvNative *')]
        .filter(node => node.checkVisibility() && node.getBoundingClientRect().right > innerWidth + 1 && !scrolls(node))
        .slice(0, 3).map(node => `${node.tagName}.${node.className}`);
    }), { message: `${id} past niet op 390px` }).toEqual([]);
    const floats = await page.evaluate(() => { const pill = document.querySelector('body > .rb-moment'); return pill ? getComputedStyle(pill).position === 'fixed' : false; });
    expect(floats).toBe(false);
  }
});
