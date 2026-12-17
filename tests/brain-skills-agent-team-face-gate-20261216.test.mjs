import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');

test('instagram skill states the current 0.90 gate, the daily starter and measured scores',async()=>{
  const s=await read('.agents/skills/instagram-composio-publisher/SKILL.md');
  const i=s.indexOf('## 2026-12-16 update: face gate 0.90');
  assert.ok(i>0);
  const t=s.slice(i);
  for(const k of ['0.90','same-person match','Kling 3 Omni video 0.80','Veo 3.1','Wan 3.0 (640) is above the ceiling','07:17 Europe/Amsterdam','read-back provider ID','No Make, no Buffer']) assert.ok(t.includes(k),k);
});

test('agent team skill records 12 agents, 40 domains and the red classification',async()=>{
  const s=await read('.agents/skills/powerhouse-agent-team/SKILL.md');
  const t=s.slice(s.indexOf('## Measured state 2026-12-16'));
  for(const k of ['All 12 agents','40 active domains','without a row limit','protective gate','stale reading','truthful no-activity','real fault']) assert.ok(t.includes(k),k);
});

test('social recovery skill marks 0.940 as history and keeps the other rules',async()=>{
  const s=await read('.agents/skills/powerhouse-social-recovery-cooperation/SKILL.md');
  const t=s.slice(s.indexOf('## 2026-12-16 note'));
  assert.match(t,/0\.90/);
  assert.match(t,/0\.940 above are history/);
  assert.match(t,/no duplicate publication/);
});

test('the agent team and recovery skills keep the incident protocol marker',async()=>{
  for(const n of ['powerhouse-agent-team','powerhouse-social-recovery-cooperation']){
    const s=await read(`.agents/skills/${n}/SKILL.md`);
    assert.match(s,/agents-skills-register-and-self-fix-v1/,n);
  }
});

test('agent team skill keeps the working rules on honest green and lock rows', () => {
  const skill = fs.readFileSync(new URL('../.agents/skills/powerhouse-agent-team/SKILL.md', import.meta.url), 'utf8');
  for (const word of [/powerhouse_agent_handoff_status_v1/, /lock row/i, /never invent/i]) assert.match(skill, word);
});
