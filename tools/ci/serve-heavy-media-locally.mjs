// Automated browsers downloaded the hero video from production on every page load,
// which used up the hosting credits. Serve video from the checkout instead.
// Only video: it has no layout effect, so CLS and font measurements stay real.
import {existsSync} from 'node:fs';
import path from 'node:path';

const VIDEO=/\/assets\/[^?#]+\.(?:mp4|webm)(?:[?#].*)?$/i;

export function localMediaPath(url,root=process.cwd()){
  const assets=path.resolve(root,'assets');
  let file;
  try{file=path.resolve(root,'.'+decodeURIComponent(new URL(url).pathname));}catch{return null;}
  return file.startsWith(assets+path.sep)&&existsSync(file)?file:null;
}

export async function serveHeavyMediaLocally(target,root=process.cwd()){
  await target.route(VIDEO,route=>{
    const file=localMediaPath(route.request().url(),root);
    return file?route.fulfill({path:file}):route.continue();
  });
}
