import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {INDEX_FILES,resolveIndexConflict as resolve} from '../tools/content-growth/resolve-daily-blog-index-conflict.mjs';
const tool=fileURLToPath(new URL('../tools/content-growth/resolve-daily-blog-index-conflict.mjs',import.meta.url));
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');
const url=slug=>'https://www.bedrijfsgeheugen.nl/blog/'+slug+'/';
const line={
 'blog/index.html':slug=>`  <a class="kaart" href="${url(slug)}"><h2>${slug}</h2></a>\n`,
 'blog/rss.xml':slug=>`<item><title>${slug}</title><link>${url(slug)}</link></item>\n`,
 'sitemap.xml':slug=>`  <url><loc>${url(slug)}</loc><lastmod>2026-12-31</lastmod></url>\n`};
const conflict=(file,ours,theirs)=>'top\n<<<<<<< HEAD\n'+ours+'=======\n'+theirs+'>>>>>>> main\nend\n';

test('both new articles stay in all three index files, in the order each file uses',()=>{
 for(const file of INDEX_FILES){
  const out=resolve(file,conflict(file,line[file]('vandaag'),line[file]('gisteren')));
  assert.equal(out.split(url('vandaag')).length,2);assert.equal(out.split(url('gisteren')).length,2);
  assert.doesNotMatch(out,/<<<<<<<|=======|>>>>>>>/);
  assert.equal(out.indexOf(url('vandaag'))<out.indexOf(url('gisteren')),file!=='sitemap.xml');
 }
});
test('anything but two added articles stays a conflict',()=>{
 const file='blog/index.html',card=line[file];
 assert.throws(()=>resolve(file,conflict(file,card('a'),'<nav>ander menu</nav>\n')),/NOT_ADD_ONLY/);
 assert.throws(()=>resolve(file,conflict(file,card('a'),'')),/NOT_ADD_ONLY/);
 assert.throws(()=>resolve(file,conflict(file,card('a'),card('a'))),/SAME_ARTICLE/);
 assert.throws(()=>resolve(file,conflict(file,card('a'),card('b')).repeat(2)),/SHAPE/);
 assert.throws(()=>resolve(file,'geen conflict\n'),/SHAPE/);
 assert.throws(()=>resolve('netlify.toml',conflict(file,card('a'),card('b'))),/OUTSIDE_INDEX/);
});
function repository(extra=false){
 const cwd=mkdtempSync(join(tmpdir(),'blog-conflict-')),git=(...args)=>execFileSync('git',args,{cwd,stdio:'pipe'});
 const write=(slug)=>{for(const file of INDEX_FILES){mkdirSync(dirname(join(cwd,file)),{recursive:true});writeFileSync(join(cwd,file),'top\n'+(slug?line[file](slug):'')+'end\n');}
  if(extra)writeFileSync(join(cwd,'other.txt'),(slug||'basis')+'\n');git('add','.');git('commit','-qm',slug||'basis');};
 git('init','-qb','main');git('config','user.name','t');git('config','user.email','t@example.com');git('config','commit.gpgsign','false');
 write();git('checkout','-qb','blog');write('vandaag');git('checkout','-q','main');write('gisteren');git('checkout','-q','blog');
 assert.notEqual(spawnSync('git',['merge','main'],{cwd}).status,0);
 return {cwd,run:spawnSync(process.execPath,[tool],{cwd,encoding:'utf8'})};
}
test('replay 31 December: a real merge conflict between two daily blogs is resolved and committable',()=>{
 const {cwd,run}=repository();
 try{
  assert.equal(run.status,0,run.stderr);
  execFileSync('git',['commit','--no-edit','-q'],{cwd,stdio:'pipe'});
  for(const file of INDEX_FILES)for(const slug of ['vandaag','gisteren'])assert.ok(readFileSync(join(cwd,file),'utf8').includes(url(slug)));
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('one conflict outside the indexes leaves every file untouched',()=>{
 const {cwd,run}=repository(true);
 try{
  assert.equal(run.status,1);assert.match(run.stderr,/OUTSIDE_INDEX:other\.txt/);
  assert.match(readFileSync(join(cwd,'sitemap.xml'),'utf8'),/<<<<<<</);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('the existing publisher uses it only after update-branch refused, before the required checks',()=>{
 const heal=workflow.slice(workflow.indexOf('- name: Self-heal required checks'),workflow.indexOf('- name: Reconcile merged daily blog'));
 const update=heal.indexOf('/update-branch'),use=heal.indexOf('node /tmp/resolve-daily-blog-index-conflict.mjs'),required=heal.indexOf('gh workflow run required-test.yml');
 assert.ok(update>0&&update<use&&use<required);
 assert.ok(heal.includes('--force-with-lease="refs/heads/$branch:$head_sha"'));
});
