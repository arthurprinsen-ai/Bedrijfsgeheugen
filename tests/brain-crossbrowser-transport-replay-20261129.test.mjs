import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isTransportFailure,replayTransportFailures} from '../tools/site-shell/transport-replay.mjs';

const burst=route=>({route,violations:['page.goto: net::ERR_SSL_PROTOCOL_ERROR at https://example.test'+route+'\nCall log:']});
const quiet={cooldownMs:0,paceMs:0,sleep:async()=>{}};

test('only a navigation transport error is replayable',()=>{
  assert.equal(isTransportFailure(burst('/a')),true);
  assert.equal(isTransportFailure({violations:['CLS 0.123>0.1']}),false);
  assert.equal(isTransportFailure({violations:['HTTP 404']}),false);
  assert.equal(isTransportFailure({violations:['page.goto: net::ERR_CERT_DATE_INVALID at https://example.test']}),false);
});

test('a recovered route passes with evidence and a persistent error stays red',async()=>{
  const results=[burst('/a'),burst('/b'),{route:'/c',violations:['CLS 0.2>0.1']}];
  const summary=await replayTransportFailures(results,async first=>first.route==='/a'?{route:'/a',violations:[]}:burst('/b'),quiet);
  assert.deepEqual(summary,{attempted:2,recovered:1,stillFailing:1});
  assert.equal(results[0].violations.length,0);
  assert.match(results[0].transportReplay.firstViolation,/ERR_SSL_PROTOCOL_ERROR/);
  assert.equal(results[1].violations.length,1);
  assert.deepEqual(results[2].violations,['CLS 0.2>0.1']);
});

test('the assurance script replays before counting failures',()=>{
  const source=readFileSync('tools/site-shell/website-cross-browser-assurance.mjs','utf8');
  assert.ok(source.indexOf('await replayTransportFailures(sweep')<source.indexOf('failures.push(result);\n  }\n}'));
});
