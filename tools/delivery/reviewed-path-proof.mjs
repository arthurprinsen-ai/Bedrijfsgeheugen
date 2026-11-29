// Read-only exact Git tree proof. Missing paths are not inferred from HTTP errors.
const SHA=/^[a-f0-9]{40}$/;
const safe=p=>typeof p==='string'&&p.length>0&&p.length<=512&&p.split('/').every(x=>/^[A-Za-z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..'&&x.toLowerCase()!=='.git');
export async function proveReviewedPath({path,ref,readCommit,readTree}){
 if(!safe(path)||!SHA.test(ref||'')||typeof readCommit!=='function'||typeof readTree!=='function')throw Error('PATH_PROOF_INPUT_INVALID');
 const c=await readCommit(ref);
 if(c?.sha!==ref||!SHA.test(c.tree||''))throw Error('PATH_PROOF_COMMIT_UNPROVEN');
 let tree=c.tree;
 const parts=path.split('/');
 for(let i=0;i<parts.length;i++){
  const t=await readTree(tree);
  if(t?.sha!==tree||t.truncated!==false||!Array.isArray(t.tree))throw Error('PATH_PROOF_TREE_UNPROVEN');
  const seen=new Set();
  for(const e of t.tree){
   if(typeof e?.path!=='string'||!e.path||e.path.includes('/')||seen.has(e.path)||!SHA.test(e.sha||''))throw Error('PATH_PROOF_ENTRY_INVALID');
   seen.add(e.path);
   if(!((e.type==='tree'&&e.mode==='040000')||(e.type==='blob'&&['100644','100755','120000'].includes(e.mode))||(e.type==='commit'&&e.mode==='160000')))throw Error('PATH_PROOF_ENTRY_INVALID');
  }
  const e=t.tree.find(e=>e.path===parts[i]);
  if(!e)return Object.freeze({state:'ABSENT',path,ref,root:c.tree,missingAt:parts.slice(0,i+1).join('/'),mutationAuthority:false});
  if(i===parts.length-1)return Object.freeze({state:'PRESENT',path,ref,root:c.tree,mode:e.mode,type:e.type,sha:e.sha,mutationAuthority:false});
  if(e.type!=='tree'||e.mode!=='040000')throw Error('PATH_PROOF_ANCESTOR_COLLISION');
  tree=e.sha;
 }
 throw Error('PATH_PROOF_UNREACHABLE');
}
