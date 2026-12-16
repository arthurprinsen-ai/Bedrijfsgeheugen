import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFrisseBlikConcreet } from '../tools/site-shell/apply-frisse-blik-concreet.mjs';

const live = '<main><section class="inhoud-kop"><h1>Frisse blik</h1></section><section class="inhoud-body" style="padding:34px 0 6px"><div class="wrap"></div></section><section class="v17-scan-page"></section></main>';

for (const [locale, scanHref] of [['nl', '/zelfscan'], ['en', '/en/zelfscan']]) {
  test(`${locale}: free self-scan sits next to the booking CTA, booking stays the primary`, () => {
    const out = applyFrisseBlikConcreet(live, locale);
    const row = out.match(/<p><a class="btn btn-primary" data-bg-conversion="adviesgesprek"[^>]*>[^<]+<\/a> <a [^>]*data-bg-conversion="zelfscan"[^>]*>[^<]+<\/a><\/p>/);
    assert.ok(row, 'both CTAs share one row, booking first');
    assert.match(row[0], new RegExp(`href="${scanHref}"`));
    assert.equal((out.match(/data-bg-conversion="adviesgesprek"/g) ?? []).length, 1);
    assert.equal((out.match(/data-bg-conversion="zelfscan"/g) ?? []).length, 1);
    assert.ok(out.indexOf('data-bg-conversion="zelfscan"') < out.indexOf('<ol'));
  });
}

test('applying twice does not duplicate the CTA', () => {
  const once = applyFrisseBlikConcreet(live, 'nl');
  assert.equal(applyFrisseBlikConcreet(once, 'nl'), once);
});
