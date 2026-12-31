#!/usr/bin/env node
// Two daily blogs in flight each add one entry at the same spot of three index files.
// Keep both entries when that is the whole conflict. Anything else stays a visible conflict.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export const INDEX_FILES=Object.freeze(['blog/index.html','blog/rss.xml','sitemap.xml']);
const CONFLICT=/^<<<<<<< [^\n]*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm;
const ENTRY={
 'blog/index.html':/^\s*<a class="kaart" href="(https:\/\/www\.bedrijfsgeheugen\.nl\/blog\/[a-z0-9-]+\/)">.*<\/a>\s*$/,
 'blog/rss.xml':/^\s*<item>.*<link>(https:\/\/www\.bedrijfsgeheugen\.nl\/blog\/[a-z0-9-]+\/)<\/link>.*<\/item>\s*$/,
 'sitemap.xml':/^\s*<url><loc>(https:\/\/www\.bedrijfsgeheugen\.nl\/blog\/[a-z0-9-]+\/)<\/loc>.*<\/url>\s*$/,
};
function entries(side,file){
 const lines=side.split('\n').filter(line=>line.trim());
 const urls=lines.map(line=>ENTRY[file].exec(line)?.[1]);
 if(!lines.length||urls.some(url=>!url))throw new Error('DAILY_BLOG_CONFLICT_NOT_ADD_ONLY:'+file);
 return urls;
}
export function resolveIndexConflict(file,source){
 if(!INDEX_FILES.includes(file))throw new Error('DAILY_BLOG_CONFLICT_OUTSIDE_INDEX:'+file);
 const blocks=[...source.matchAll(CONFLICT)];
 if(blocks.length!==1)throw new Error('DAILY_BLOG_CONFLICT_SHAPE:'+file);
 const [whole,candidate,main]=blocks[0];
 const added=entries(candidate,file),existing=entries(main,file);
 if(added.some(url=>existing.includes(url)))throw new Error('DAILY_BLOG_CONFLICT_SAME_ARTICLE:'+file);
 const gap=file==='sitemap.xml'?'':'\n';
 // Cards and feed run newest first, the sitemap oldest first.
 const kept=file==='sitemap.xml'?main+gap+candidate:candidate+gap+main;
 const output=source.replace(whole,()=>kept);
 if(/^(?:<<<<<<<|=======|>>>>>>>)/m.test(output))throw new Error('DAILY_BLOG_CONFLICT_MARKER_LEFT:'+file);
 return output;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const conflicted=execFileSync('git',['diff','--name-only','--diff-filter=U'],{encoding:'utf8'}).split('\n').filter(Boolean);
  if(!conflicted.length)throw new Error('DAILY_BLOG_CONFLICT_NONE');
  const outside=conflicted.filter(file=>!INDEX_FILES.includes(file));
  if(outside.length)throw new Error('DAILY_BLOG_CONFLICT_OUTSIDE_INDEX:'+outside.join(','));
  const resolved=conflicted.map(file=>[file,resolveIndexConflict(file,readFileSync(file,'utf8'))]);
  for(const [file,output] of resolved)writeFileSync(file,output);
  execFileSync('git',['add','--',...conflicted]);
  console.log('DAILY_BLOG_INDEX_CONFLICT_RESOLVED:'+conflicted.join(','));
 }catch(error){console.error('::error::'+(error instanceof Error?error.message:String(error)));process.exitCode=1;}
}
