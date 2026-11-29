import test from 'node:test';import assert from 'node:assert/strict';
import {buildLinkGraph,validateMoneyPages} from '../tools/seo-order-engine/link-graph.mjs';
const origin='https://www.bedrijfsgeheugen.nl',source=origin+'/source',target=origin+'/target';
const out=html=>[...buildLinkGraph([{canonical:source,html}]).outbound.get(source)];
for(const [name,html] of [
 ['script whitespace',`<script>const s='<a href="${target}">fake</a>';</script >`],
 ['script attributes on end tag',`<script><a href="${target}"></script ignored>`],
 ['style whitespace',`<style><a href="${target}"></style >`],
 ['template',`<template><a href="${target}">fake</a></template>`],
 ['nested template',`<template><template><a href="${target}">fake</a></template></template>`],
 ['comment',`<!-- <a href="${target}">fake</a> -->`],
 ['attribute text',`<div data-example='<a href="${target}">fake</a>'></div>`],
 ['escaped text',`&lt;a href="${target}"&gt;fake&lt;/a&gt;`],
 ['noscript',`<noscript><a href="${target}">fake</a></noscript>`],
 ['external hostname',`<a href="https://www.bedrijfsgeheugen.nl.evil.example/target">fake</a>`],
 ['self link',`<a href="${source}">self</a>`],
 ['SVG anchor',`<svg><a href="${target}">foreign</a></svg>`]
])test('does not count '+name,()=>assert.deepEqual(out(html),[]));
for(const html of [`<a href="${target}">good</a>`,`<A HREF='${target}'>good</A>`,`<a href = "${target}?x=1&amp;y=2#part">good</a>`,`<a href=${target}>good</a>`,`<script>ignore</script ><a href="${target}">good</a>`])test('counts actual anchor '+html,()=>assert.deepEqual(out(html),[target]));
test('order and dedup are preserved',()=>assert.deepEqual(out(`<a href="${target}">one</a><a href="${origin}/second">two</a><a href="${target}#x">again</a>`),[target,origin+'/second']));
test('fake anchor cannot satisfy money-page inbound evidence',()=>assert.ok(validateMoneyPages([{canonical:source,html:`<!-- <a href="${target}">fake</a> -->`},{canonical:target,html:''}],{pages:[{role:'money',route:target}]}).some(s=>s.includes('orphan'))));
test('actual anchor satisfies money-page inbound evidence',()=>assert.deepEqual(validateMoneyPages([{canonical:source,html:`<a href="${target}">good</a>`},{canonical:target,html:''}],{pages:[{role:'money',route:target}]}),[]));
