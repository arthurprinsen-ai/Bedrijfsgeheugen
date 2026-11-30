import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync('pages/scan.html','utf8');
const expected=[
 ['https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js','sha384-vsrfeLOOY6KuIYKDlmVH5UiBmgIdB1oEf7p01YgWHuqmOHfZr374+odEv96n9tNC'],
 ['https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js','sha384-aBc0BOllaGWrQx51DYt978St/L7B+21jzNGc4N/jnGD0NxGwj8S/ftRgW0AkXIak'],
 ['https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js','sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU']
];
for(const [url,integrity] of expected)test('exact version and SRI '+url,()=>{
 const tags=[...page.matchAll(/<script\b[^>]*>/gi)].map(x=>x[0]);
 const matched=tags.filter(x=>x.includes(`src="${url}"`));assert.equal(matched.length,1);
 assert.ok(matched[0].includes(`integrity="${integrity}"`));assert.ok(matched[0].includes('crossorigin="anonymous"'));
});
test('all SRI scripts load before workshop consumer',()=>{for(const [url] of expected)assert.ok(page.indexOf(url)<page.indexOf('/assets/scan-workshop.js'));});
