import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const lines=JSON.parse(readFileSync('config/bg-static-i18n-en.d/api-questions-owner-pages-2027-01-01.json','utf8'));
const pages={'exact-online-koppeling.html':/Exact Online API/,'api-koppeling-laten-maken.html':/API-koppeling/};
const seen=new Set();
for(const [page,topic] of Object.entries(pages)){
  const html=readFileSync(page,'utf8');
  const graph=JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1])['@graph'];
  const faq=graph.find(n=>n['@type']==='FAQPage').mainEntity;
  test(`${page}: every structured answer is visible in the same words`,()=>{
    for(const q of faq)assert.ok(html.includes(`<b>${q.name}</b><p>${q.acceptedAnswer.text}</p>`),q.name);
    assert.equal(new Set(faq.map(q=>q.name)).size,faq.length);
  });
  test(`${page}: the API question is answered and the booking CTA stays`,()=>{
    const added=faq.filter(q=>lines[q.name]);
    assert.equal(added.length,2);
    assert.ok(added.every(q=>topic.test(q.name)&&lines[q.acceptedAnswer.text]));
    added.forEach(q=>{seen.add(q.name);seen.add(q.acceptedAnswer.text);});
    assert.match(html,/data-money-primary href="\/frisse-blik"/);
  });
}
test('no English line is left without its Dutch source',()=>{
  assert.deepEqual([...seen].sort(),Object.keys(lines).sort());
});
