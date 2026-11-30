import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync} from 'node:fs';

test('no published blog shows raw FAQ source lines',()=>{
  const raw=readdirSync('blog',{withFileTypes:true})
    .filter(entry=>entry.isDirectory())
    .map(entry=>`blog/${entry.name}/index.html`)
    .filter(file=>existsSync(file)&&/<(?:p|li)[^>]*>(?:(?!<\/(?:p|li)>)[\s\S])*?FAQ:[^<]*\|\|/i.test(readFileSync(file,'utf8')));
  assert.deepEqual(raw,[]);
});

test('no published blog repeats the FAQ heading',()=>{
  const repeated=readdirSync('blog',{withFileTypes:true})
    .filter(entry=>entry.isDirectory())
    .map(entry=>`blog/${entry.name}/index.html`)
    .filter(file=>existsSync(file)&&/Veelgestelde vragen<\/h2>\s*<h2[^>]*>\s*Veelgestelde vragen/i.test(readFileSync(file,'utf8')));
  assert.deepEqual(repeated,[]);
});

test('the publisher adds no second FAQ heading',()=>{
  const code=["import sys; sys.path.insert(0,'scripts')","from publish_approved_blog import render","print(render('Intro.\\n\\n## Veelgestelde vragen\\n\\nFAQ: Q? || A.').count('Veelgestelde vragen'))"].join('\n');
  assert.equal(execFileSync('python3',['-B','-c',code],{encoding:'utf8'}).trim(),'1');
});
