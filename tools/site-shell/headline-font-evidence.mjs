// Diagnostic only: which font renders the headline, and how tall it is with and
// without the webfonts. Records numbers and font family names, no page text.
// It never changes the layout shift pass/fail decision.
const SELECTOR = 'main h1';
const TIMEOUT_MS = 15000;

async function measure(page) {
  const box = await page.evaluate(selector => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const style = getComputedStyle(el);
    return {
      height: Math.round(el.getBoundingClientRect().height),
      width: el.clientWidth,
      lineHeight: parseFloat(style.lineHeight),
      fontSize: parseFloat(style.fontSize),
    };
  }, SELECTOR);
  if (!box) return null;
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const { root } = await session.send('DOM.getDocument');
    const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector: SELECTOR });
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
    return { ...box, fonts: fonts.slice(0, 4).map(font => ({ family: String(font.familyName).slice(0, 60), webfont: font.isCustomFont === true })) };
  } finally {
    await session.detach().catch(() => undefined);
  }
}

export async function collectHeadlineFontEvidence(context, url) {
  const result = {};
  for (const [name, blockFonts] of [['webfont', false], ['fallback', true]]) {
    let page;
    try {
      page = await context.newPage();
      if (blockFonts) await page.route(/\.woff2?(\?|$)/, route => route.abort());
      await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT_MS });
      await page.waitForTimeout(1000);
      result[name] = await measure(page);
    } catch (error) {
      result[name] = { error: String(error?.name || 'Error') };
    } finally {
      await page?.close().catch(() => undefined);
    }
  }
  return result;
}
