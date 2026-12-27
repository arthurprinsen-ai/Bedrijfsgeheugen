// LINKEDIN_GET_COMPANY_INFO returns only the FIRST organization of a page, and
// LinkedIn does not keep the order of a member's organizations stable. With two
// administered pages one read therefore proves only one of them. Read-only:
// absence is reported only after every page was read, in two passes.
export const ORGANIZATION_PAGE_LIMIT=8;

export function mentionsOrganization(value,targetOrg){
  const id=String(targetOrg||'').replace(/^urn:li:organization:/,'').trim();
  if(!/^\d+$/.test(id))return false;
  const seen=item=>{
    if(item===null||item===undefined)return false;
    if(typeof item==='string'||typeof item==='number'){
      const text=String(item).trim();
      return text===id||text==='urn:li:organization:'+id;
    }
    return typeof item==='object'&&Object.values(item).some(seen);
  };
  return seen(value);
}

/** readPage(start) performs the provider read. `first` is the page already read
 * at start 0. An error on a later page means there are no further organizations
 * or no answer: it never proves the organization, and never hides the first page. */
export async function findAdministeredOrganization({first,targetOrg,readPage,passes=2}={}){
  if(mentionsOrganization(first,targetOrg))return {verified:true,page:first,reads:0};
  let reads=0;
  for(let pass=0;pass<passes;pass++){
    for(let start=pass===0?1:0;start<ORGANIZATION_PAGE_LIMIT;start++){
      let page;
      reads++;
      try{page=await readPage(start);}catch{break;}
      if(mentionsOrganization(page,targetOrg))return {verified:true,page,reads};
    }
  }
  return {verified:false,page:first,reads};
}

/** Which page may be the author? The configured page, and only after its own live
 * administrator check. More administered pages do not make that ambiguous; without
 * that check, more than one candidate still is. */
export function selectCompanyAuthor(state){
  const valid=value=>typeof value==='string'&&/^urn:li:organization:[A-Za-z0-9_-]+$/.test(value.trim());
  const urns=[...new Set((Array.isArray(state?.company_author_urns)?state.company_author_urns:[])
    .filter(valid).map(value=>value.trim()))];
  const verified=state?.company_author_urn;
  if(state?.company_ready===true&&state?.company_author_source==='live_org_acl'
    &&valid(verified)&&urns.includes(verified.trim()))return {author:verified.trim(),error:null};
  if(urns.length===1)return {author:urns[0],error:null};
  return {author:null,error:urns.length?'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_AMBIGUOUS':'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_UNVERIFIED'};
}
