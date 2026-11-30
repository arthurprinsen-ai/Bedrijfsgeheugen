import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';

test('no published blog shows raw FAQ source lines',()=>{
  const raw=readdirSync('blog',{withFileTypes:true})
    .filter(entry=>entry.isDirectory())
    .map(entry=>`blog/${entry.name}/index.html`)
    .filter(file=>existsSync(file)&&/<(?:p|li)[^>]*>(?:(?!<\/(?:p|li)>)[\s\S])*?FAQ:[^<]*\|\|/i.test(readFileSync(file,'utf8')));
  assert.deepEqual(raw,[]);
});
