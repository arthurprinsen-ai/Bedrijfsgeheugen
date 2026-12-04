import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { completedSocialEvaluationWindows } from '../supabase/functions/_shared/social-learning-due-evidence.mjs';

const observed={post_id:'linkedin:example',window_hours:24,metric_vector:{impressions:32}};

test('a descriptive observation leaves the original hourly window due',()=>{
  const existing=[
    {...observed,evaluation_id:'original-variant-observation:02757c'},
    {...observed,evaluation_id:'evaluation:linkedin:other:24'},
    {...observed,evaluation_id:'evaluation:linkedin:example:48'},
    {...observed,evaluation_id:'evaluation:linkedin:example:24',metric_vector:{impressions:null}}
  ];
  assert.equal(completedSocialEvaluationWindows(existing).size,0);
});

test('the exact original evaluation completes its own window, including zero observations',()=>{
  const original={...observed,evaluation_id:'evaluation:linkedin:example:24',metric_vector:{impressions:0}};
  const done=completedSocialEvaluationWindows([original,original]);
  assert.deepEqual([...done],['linkedin:example:24']);
  assert.equal(done.has('linkedin:example:48'),false);
});

test('the original due-post path reads and checks canonical evaluation IDs',()=>{
  const edge=readFileSync(new URL('../supabase/functions/social-learning-store/index.ts',import.meta.url),'utf8');
  assert.match(edge,/select\('evaluation_id,post_id,window_hours,metric_vector'\)[^\n]*\.like\('evaluation_id','evaluation:%'\)/);
  assert.match(edge,/const done=completedSocialEvaluationWindows\(evals\|\|\[\]\)/);
});
