import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PRODUCTION_URL || 'https://www.bedrijfsgeheugen.nl';

test('production Portal V2 renders the canonical CSRD & Impact module', async ({ page, request }) => {
  test.setTimeout(60_000);
  const nonce = `${Date.now()}`;
  const response = await page.goto(`${BASE_URL}/portal-v2/?bg_dom_readback=${nonce}`, {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  });

  expect(response, 'Portal V2 must return an HTTP response').not.toBeNull();
  expect(response.status(), 'Portal V2 must be reachable in production').toBeLessThan(400);

  // Select the canonical route ID. A first text match may select a menu label
  // or legacy button and incorrectly count as CSRD production evidence.
  const csrdNav = page.locator('.portal-single-navigation [data-nav-target="csrd-impact"]');
  await expect(csrdNav).toHaveCount(1);
  // Native desktop navigation is intentionally progressive: reveal the group
  // before verifying the real canonical target, not a hidden legacy shortcut.
  // The descendant selector must be evaluated relative to each details
  // candidate, not from the external navigation ancestor in the old filter.
  const csrdGroup=page.locator('.portal-single-navigation details.portal-single-nav-group:has([data-nav-target="csrd-impact"])');
  await expect(csrdGroup).toHaveCount(1);
  await csrdGroup.locator('summary').click();
  await expect(csrdGroup).toHaveAttribute('open','');
  await expect(csrdNav).toBeVisible({ timeout: 15_000 });
  await csrdNav.click();
  const view = page.locator('#portalView');
  await expect(view, 'native CSRD page must be selected').toHaveAttribute('data-page-id', 'csrd-impact');
  await expect(view, 'native CSRD page must be visible').toHaveAttribute('aria-hidden', 'false');
  const cockpit = view.locator('.csrd-cockpit');
  await expect(cockpit, 'CSRD cockpit must render under the selected V2 page').toBeVisible();
  await expect(cockpit.getByText('CSRD Readiness', { exact: true })).toBeVisible();
  await expect(page.getByText('Voorbeelddata · geen live claim', { exact: true })).toBeVisible();
  // One way back on every page: the shared button, not a second close control.
  await expect(page.getByRole('button', { name: 'Sluit CSRD dashboard' })).toBeHidden();
  await expect(view.locator('.pvclose')).toBeVisible();

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).toContain('CO₂ & Klimaat');
  expect(bodyText).toContain('Water');
  expect(bodyText).toContain('Circulariteit');
  expect(bodyText).toContain('Social');
  expect(bodyText).toContain('Governance');
  expect(bodyText).not.toMatch(/●\s*Live data/i);
  expect(bodyText).not.toMatch(/audit-ready/i);

  await view.locator('.pvclose').click();
  await expect(view).toHaveAttribute('aria-hidden', 'true');

  for (const asset of ['/portal-v2/csrd-impact.js', '/portal-v2/csrd-impact.css']) {
    const assetResponse = await request.get(`${BASE_URL}${asset}?bg_dom_readback=${nonce}`);
    expect(assetResponse.status(), `${asset} must be served from production`).toBe(200);
    expect((await assetResponse.body()).byteLength, `${asset} must not be empty`).toBeGreaterThan(100);
  }
});
