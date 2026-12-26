import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const page=name=>fs.readFileSync(`${name}.html`,'utf8');
// Code is located by position; no HTML is filtered here.
const code=(name,needle)=>{const h=page(name),start=h.lastIndexOf('<script',h.indexOf(needle)),open=h.indexOf('>',start);return h.slice(open+1,h.indexOf('</script>',open));};
// Every nl/en pair passed to the text helper of a page.
const pairs=(name,needle,helper)=>{
  const found=[],source=code(name,needle),call=new RegExp(`\\b${helper}\\((?=['"])`,'g');
  for(const m of source.matchAll(call)){
    let i=m.index+m[0].length,quote='',end=-1;
    for(;i<source.length;i++){
      const c=source[i];
      if(quote){if(c==='\\')i++;else if(c===quote)quote='';}
      else if(c==="'"||c==='"')quote=c;
      else if(c===')'){end=i;break;}
      else if(c==='(')break;
    }
    if(end>0)found.push(vm.runInNewContext('['+source.slice(m.index+m[0].length,end)+']'));
  }
  return found;
};

for(const [name,needle,helper,least] of [['ai-scan','VOORBEELD_EN','tx',15],['ai-scan','bg-benchmark-intake','tx',6],['monitor','/api/monitor','T',20],['ai-modelwijzer','function advise()','T',60]])
  test(`${name} (${needle}): every text has an English version`,()=>{
    const list=pairs(name,needle,helper);
    assert.ok(list.length>=least,`${list.length} texts found`);
    for(const [nl,en] of list){assert.equal(typeof en,'string',nl);assert.ok(en.trim()||!nl.trim(),nl);}
  });

test('English monitor answers keep the stored Dutch values and option order',()=>{
  const source=code('monitor','/api/monitor');
  const dutch=vm.runInNewContext(source.slice(source.indexOf('var V=[')+6,source.indexOf('];',source.indexOf('var V=['))+1));
  const english=vm.runInNewContext('('+source.slice(source.indexOf('var VEN={')+8,source.indexOf('};',source.indexOf('var VEN={'))+1)+')');
  for(const q of dutch){
    assert.ok(english[q.k]?.v,q.k);
    if(q.hint)assert.ok(english[q.k].hint,q.k);
    if(q.o&&q.k!=='provincie')assert.equal(english[q.k].o.length,q.o.length,q.k);
  }
  assert.match(source,/a\[q\.k\]=q\.o\[\+b\.dataset\.n\]/);
});

test('the English AI scan stores the same levels and treats both example sets as examples',()=>{
  const source=code('ai-scan','VOORBEELD_EN');
  assert.match(source,/<option value="'\+o\+'"/);
  assert.match(source,/\[VOORBEELD,VOORBEELD_EN\]\.some/);
  assert.match(code('ai-scan','bg-benchmark-intake'),/tr\[data-totaal\]/);
});

test('every Dutch model note has an English one',()=>{
  const {models}=JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
  const noted=models.filter(m=>m.orientation_note_nl||m.orientation_note_en);
  assert.ok(noted.length>0);
  for(const m of noted)assert.ok(m.orientation_note_nl&&m.orientation_note_en,m.id);
});

test('the icon size rule leaves charts and drawings at full width',()=>{
  const build=fs.readFileSync('tools/bouw-v18-chrome.mjs','utf8');
  assert.ok(build.includes('.inhoud-body svg:not([width]):not([height]):not([role="img"]){width:1.4em'));
  for(const name of ['ai-scan','hoe-het-werkt','expertises','excel-als-crm','cijfers-bedrijfsoverdracht','wijzigingen-uitgelegd']){
    const html=page(name),tags=html.split('<svg').slice(1).map(x=>x.slice(0,x.indexOf('>')));
    assert.ok(tags.some(t=>t.includes('role="img"')&&/viewBox="0 0 [4-7]\d\d /.test(t)),name);
  }
});
