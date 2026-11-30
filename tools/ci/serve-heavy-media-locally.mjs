// Automated browsers downloaded assets from production on every page load, which
// used up the hosting credits. Three rules, from narrow to broad:
// - video always comes from the checkout (no layout effect, measurements stay real);
// - a local candidate (127.0.0.1) gets every production asset URL from the checkout,
//   so it tests its own CSS and scripts instead of the ones already live. Production
//   font URLs are aborted: from 127.0.0.1 CORS already rejected them after download,
//   so the rendered result is the same without the traffic;
// - checks that do not measure loading behaviour may reuse each production asset
//   within one process, because request interception disables the browser cache.
import {existsSync} from 'node:fs';
import path from 'node:path';

const VIDEO=/\/assets\/[^?#]+\.(?:mp4|webm)(?:[?#].*)?$/i;
const SITE_ASSET=/^https:\/\/(?:www\.)?bedrijfsgeheugen\.nl\/assets\//i;
const FONT=/\.(?:woff2?|ttf|otf)(?:[?#].*)?$/i;
const LOCAL_PAGE=/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/i;
const fetched=new Map();

export function localMediaPath(url,root=process.cwd()){
  const assets=path.resolve(root,'assets');
  let file;
  try{file=path.resolve(root,'.'+decodeURIComponent(new URL(url).pathname));}catch{return null;}
  return file.startsWith(assets+path.sep)&&existsSync(file)?file:null;
}

async function reuseOnce(route){
  const url=route.request().url();
  if(route.request().method()!=='GET') return route.continue();
  let hit=fetched.get(url);
  if(!hit){
    try{
      const response=await route.fetch();
      const headers={...response.headers()};
      delete headers['content-encoding'];
      delete headers['content-length'];
      hit={status:response.status(),headers,body:await response.body()};
    }catch{return route.continue();}
    if(hit.status===200) fetched.set(url,hit);
  }
  return route.fulfill(hit);
}

export async function serveHeavyMediaLocally(target,{root=process.cwd(),pageUrl='',reuse=false}={}){
  const fromCheckout=route=>{
    const file=localMediaPath(route.request().url(),root);
    return file?route.fulfill({path:file}):null;
  };
  // Playwright tries the most recently registered route first: video goes last.
  if(LOCAL_PAGE.test(pageUrl)) await target.route(SITE_ASSET,route=>
    FONT.test(route.request().url())?route.abort():fromCheckout(route)??route.continue());
  else if(reuse) await target.route(SITE_ASSET,reuseOnce);
  await target.route(VIDEO,route=>fromCheckout(route)??route.continue());
}
