import test from 'node:test';
import assert from 'node:assert/strict';
import { INHOUD_CSS } from '../tools/bouw-v18-chrome.mjs';

test('nested standalone article wrappers have a stable responsive cap independent of font glyph metrics',()=>{
 const general='.inhoud-body>.wrap>:not(section){max-width:72ch}';
 const nested='.inhoud-body>.wrap>.wrap{max-width:min(100%,45rem)}';
 const section='.inhoud-body>.wrap>section{max-width:none;clear:both}';
 assert.equal(INHOUD_CSS.split(nested).length,2);
 assert.ok(INHOUD_CSS.indexOf(general)>=0);
 assert.ok(INHOUD_CSS.indexOf(nested)>INHOUD_CSS.indexOf(general));
 assert.ok(INHOUD_CSS.indexOf(section)>INHOUD_CSS.indexOf(nested));
 // The observed 712.3px fallback -> 720px loaded geometry is consistent with
 // 72ch clamped by the parent. The replacement cap does not depend on ch.
 // This is a geometry replay, not an actual browser measurement.
 const parent=720, rootRem=16, fallbackZero=712.3/72, loadedZero=10.4;
 const previous=zero=>Math.min(parent,72*zero);
 const corrected=container=>Math.min(container,45*rootRem);
 assert.equal(previous(fallbackZero),712.3);
 assert.equal(previous(loadedZero),720);
 assert.equal(corrected(parent),720);
 assert.equal(corrected(342),342);
 assert.equal(corrected(1120),720);
});

test('direct prose, wide sections and pre-existing TOC streaming contract stay intact',()=>{
 assert.match(INHOUD_CSS,/\.inhoud-body>\.wrap>:not\(section\)\{max-width:72ch\}/);
 assert.match(INHOUD_CSS,/\.inhoud-body>\.wrap>section\{max-width:none;clear:both\}/);
 assert.ok(INHOUD_CSS.includes('.inhoud-body>.wrap>.bgx-opdezepagina{float:none;position:static;'));
 assert.ok(!INHOUD_CSS.includes('.inhoud-body .wrap>*{max-width:72ch}'));
});
