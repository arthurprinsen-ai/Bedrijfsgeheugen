const { test, expect } = require('@playwright/test');

// Ingelogde weergave met een verzonnen klant: de echte clientcode, een nagebootste sessie en een nagebootste API.
// Er gaat niets naar de server en er zijn geen klantgegevens nodig.
const BASE = process.env.PORTAL_BROWSER_READBACK_URL || process.env.PRODUCTION_URL || process.env.PREVIEW_URL || 'https://www.bedrijfsgeheugen.nl';
const STATE = {
  company: { name: 'Voorbeeld Installatietechniek B.V.' }, user: { role: 'Eigenaar' },
  portal: {
    company: { name: 'Voorbeeld Installatietechniek B.V.' },
    profile: { headcount: 38, hourlyCost: 52, manualHoursPerWeek: 14 },
    metrics: { revenue: 4200000, ebitda: 504000, grossMargin: 38 },
    roadmap: { items: [{ title: 'Kick-off', start: 1, duration: 3, progress: 40 }] }
  }
};

test.describe.configure({ timeout: 120000 });

async function signIn(page) {
  await page.addInitScript(() => {
    const user = { id: 'synthetic-user', email: 'eigenaar@voorbeeld.test', user_metadata: { full_name: 'Marieke Jansen' }, app_metadata: {}, jwt: async () => 'synthetic' };
    window.netlifyIdentity = { init() {}, currentUser: () => user, on(event, fn) { if (event === 'init') setTimeout(() => fn(user), 0); }, off() {}, open() {}, close() {}, logout() {} };
  });
  await page.route('https://identity.netlify.com/**', route => route.abort());
  await page.route('**/api/**', route => {
    const request = route.request();
    if (request.method() === 'GET' && new URL(request.url()).pathname === '/api/portal-state') return route.fulfill({ json: STATE });
    return route.fulfill({ status: 404, json: { error: 'SYNTHETIC_NOT_FOUND' } });
  });
}

test('signed-in phone home is readable, personal and free of overlap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.goto(`${BASE}/portal-v2/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await expect(page.locator('.welcome h1')).toContainText('Marieke', { timeout: 30000 });
  await expect(page.locator('.entrepreneur-home[data-signed-in="true"] .eh-next')).toBeVisible();

  await expect(page.locator('#portalAccount')).toHaveText('MJ');
  await expect(page.locator('#portalAccountPanel .portal-popover-meta strong')).toHaveText('Marieke Jansen');

  // axe slaat tekst op een verloop over; reken daarom zelf tegen de lichtste kleur van het vlak.
  const contrasts = await page.locator('.eh-next').evaluate(card => {
    const lum = rgb => { const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const back = lum([33, 85, 90]);
    return [...card.querySelectorAll('h3,p')].filter(node => node.checkVisibility()).map(node => {
      const text = lum(getComputedStyle(node).color.match(/[\d.]+/g).slice(0, 3).map(Number));
      return { text: node.textContent.slice(0, 40), ratio: (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05) };
    });
  });
  expect(contrasts.length).toBeGreaterThan(0);
  for (const item of contrasts) expect(item.ratio, item.text).toBeGreaterThanOrEqual(4.5);

  const covered = await page.locator('.portal-mobile-primary button').evaluateAll(nodes => nodes.filter(node => {
    const box = node.getBoundingClientRect();
    return [0.15, 0.5, 0.85].some(x => !node.contains(document.elementFromPoint(box.left + box.width * x, box.top + box.height / 2)));
  }).map(node => node.textContent.trim()));
  expect(covered).toEqual([]);

  const ownFirst = await page.evaluate(() => {
    const own = document.querySelector('.entrepreneur-home'), general = document.querySelector('main > [data-owner-os]');
    return !general || Boolean(own.compareDocumentPosition(general) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(ownFirst).toBe(true);
});

test('signed-in detail pages read in the order you see them', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  for (const id of ['actieve-acties', 'businesscase', 'roadmap']) {
    await page.goto(`${BASE}/portal-v2/?page=${id}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await expect(page.locator('#portalView.open #pvNative > *').first()).toBeVisible({ timeout: 30000 });
    await expect(page.locator('details[data-entrepreneur-guide]')).toHaveJSProperty('open', false);
    const order = await page.locator('#portalView .pvbody').evaluate(body => {
      const native = body.querySelector('#pvNative'), proof = body.querySelector('[data-trusted-advisor-assurance]');
      return { dom: Boolean(native.compareDocumentPosition(proof) & Node.DOCUMENT_POSITION_FOLLOWING), visual: proof.getBoundingClientRect().top >= native.getBoundingClientRect().bottom - 1 };
    });
    expect(order, id).toEqual({ dom: true, visual: true });
  }
});

test('a page change is announced to VoiceOver and TalkBack, and the page can be read aloud', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.addInitScript(() => {
    window.__spoken = [];
    const voices = [{ name: 'Extern', lang: 'nl-NL', localService: false }, { name: 'Toestel', lang: 'nl_NL', localService: true }];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, speak: item => window.__spoken.push([item.text, item.voice.name]), cancel() {}, pause() {}, resume() {} } });
  });
  await page.goto(`${BASE}/portal-v2/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await expect(page.locator('.welcome h1')).toContainText('Marieke', { timeout: 30000 });
  await page.locator('[data-mobile-primary-target="actieve-acties"]').click();
  await expect(page.locator('#pvTitle')).toBeFocused();
  await expect(page).toHaveTitle('Actieve acties · Bedrijfsgeheugen');
  await expect(page.locator('main.main')).toHaveJSProperty('inert', true);

  await page.locator('.ra-play').click();
  await expect(page.locator('.ra-play')).toHaveText('Pauze');
  await expect(page.locator('.ra-stop')).toBeInViewport();
  expect(await page.evaluate(() => window.__spoken[0][1])).toBe('Toestel');
  await page.locator('.ra-stop').click();
  await expect(page.locator('.ra-play')).toHaveText('Lees voor');

  await page.locator('.pvclose').click();
  await expect(page.locator('main.main')).toHaveJSProperty('inert', false);
  await expect(page.locator('.welcome h1')).toBeFocused();
});

test('pages from every group share one experience on a phone', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  for (const id of ['advies', 'strategiemodellen', 'roadmap', 'taken-werkstromen', 'gegevens-invullen', 'ai-capabilities', 'uitvoeringsladder', 'wijzigingen', 'csrd-impact', 'exit', 'trust-center', 'eu-ai-act-audit']) {
    await page.goto(`${BASE}/portal-v2/?page=${id}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // Ook beveiligde pagina's openen via een directe link zodra de klant bekend is.
    await expect(page.locator('#portalView.open')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('#portalView')).toHaveAttribute('data-page-id', id);
    await expect(page.locator('#portalView .ra-play')).toBeVisible();
    await expect(page.locator('#pvNative > *').first()).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1200);
    const faults = await page.locator('#portalView').evaluate(root => {
      const seen = [...root.querySelectorAll('*')].filter(node => node.checkVisibility({ visibilityProperty: true }) && node.getBoundingClientRect().width > 0);
      const name = node => `${node.tagName}.${node.className?.baseVal ?? node.className} ${node.textContent.trim().slice(0, 24)}`;
      return {
        small: seen.filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.data.trim().length > 1) && parseFloat(getComputedStyle(node).fontSize) < 12).map(name).slice(0, 5),
        tap: seen.filter(node => node.matches('button,select,summary') && node.getBoundingClientRect().height < 43.5).map(name).slice(0, 5),
        codes: (root.innerText.match(/PORTAL\.[A-Z.]+|INSUFFICIENT_\w+|tenant-scoped|writeback/gi) || []).slice(0, 5)
      };
    });
    expect(faults, id).toEqual({ small: [], tap: [], codes: [] });
    // Eén tik opent, nog een tik sluit.
    const fold = page.locator('#portalView .pg-fold:not([open]):not(.pg-fold .pg-fold)').first();
    if (await fold.count()) {
      const row = await fold.elementHandle();
      await (await row.$('summary')).click();
      expect(await row.evaluate(node => node.open), `${id}: one tap opens`).toBe(true);
      await (await row.$('summary')).click();
      expect(await row.evaluate(node => node.open), `${id}: the next tap closes`).toBe(false);
    }
  }
});

test('what waits is counted, handled one at a time and never filled with sample activity', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  let saved = structuredClone(STATE);
  saved.portal.tasks = { items: [{ id: 'een', title: 'Offerte nabellen', due: '2026-12-30', status: 'Open' }, { id: 'twee', title: 'Gesprek plannen', due: '2026-12-31', status: 'Open' }] };
  await page.route('**/api/portal-state', route => route.fulfill({ json: saved }));
  await page.goto(`${BASE}/portal-v2/?vandaag=1`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  const today = page.locator('dialog.vd');
  await expect(today).toBeVisible({ timeout: 30000 });
  await expect(today.locator('h2')).toHaveText('Offerte nabellen');
  await expect(today.locator('.vd-progress')).toHaveText('1 van 2');

  // Zonder bevestiging van de server blijft de taak open staan.
  await today.getByRole('button', { name: 'Is klaar' }).click();
  await expect(today.getByRole('button', { name: /Niet opgeslagen/ })).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#portalNotifications .ps-badge')).toHaveText('2');

  await today.getByRole('button', { name: 'Volgende' }).click();
  await expect(today.locator('h2')).toHaveText('Gesprek plannen');
  await today.getByRole('button', { name: 'Sluiten' }).click();
  await page.locator('#portalNotifications').click();
  await expect(page.locator('.ps-summary')).toHaveText('2 dingen vragen aandacht.');
  await expect(page.locator('#portalNotificationsList')).not.toContainText(/geleden/);
  expect(await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration('/portal-v2/'))?.active))).toBe(true);
});
