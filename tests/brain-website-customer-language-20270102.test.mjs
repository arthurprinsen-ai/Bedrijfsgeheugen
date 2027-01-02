import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('canonical customer language covers old labels in NL and EN and retains technical identifiers and URLs',async()=>{
  const {customerLanguage}=await import('../assets/customer-language.mjs');
  const source='Powerhouse Intelligence, Powerhouse Agents, Powerhouse Connect, Heartbeat, Company Brain, ONE BRAIN, AI Brain, Brein, Powerhouse';
  assert.equal(customerLanguage(source,'nl'),'Keuzekompas, Slimme assistenten, Systeemkoppelingen, Bedrijfsradar, Bedrijfsinzicht, Bedrijfsinzicht, Bedrijfsinzicht, Bedrijfsinzicht, Bedrijfsgeheugen');
  assert.equal(customerLanguage(source,'en'),'Decision guidance, Smart assistants, System integrations, Business radar, Business insights, Business insights, Business insights, Business insights, Bedrijfsgeheugen');
  assert.equal(customerLanguage('https://www.bedrijfsgeheugen.nl/powerhouse-status powerhouse_agent_id','nl'),'https://www.bedrijfsgeheugen.nl/powerhouse-status powerhouse_agent_id');
  assert.equal(customerLanguage('Heartbeat: effect en resultaat opvolgen','nl'),'Resultaatcheck: effect en resultaat opvolgen');
  assert.equal(customerLanguage('Powerhouse Intelligence, Agents en Connect','nl'),'Keuzekompas, Slimme assistenten en Systeemkoppelingen');
  const clean=customerLanguage(source,'nl'); assert.equal(customerLanguage(clean,'nl'),clean);
});
test('existing final site and CMS runtime use shared presentation language, not a second publisher',()=>{
  const build=readFileSync('tools/site-shell/apply-cms-runtime.mjs','utf8');
  const runtime=readFileSync('assets/cms-runtime.js','utf8');
  assert.match(build,/normalizeCustomerHtml\(html/); assert.match(runtime,/import\('\/assets\/customer-language\.mjs'\)/);
  assert.match(runtime,/if\(surface\(\)==='website'/);
});
