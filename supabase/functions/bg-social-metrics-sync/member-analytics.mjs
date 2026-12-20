// Only call with the original, live-verified account and canonical post.
export async function memberTotals(account,post,send){
  const urn=post.external_post_id;
  const match=/^urn:li:(share|ugcPost):([0-9]+)$/.exec(urn);
  if(!match || post.tenant_id!=='canonical' || post.channel_kind!=='linkedin_personal' ||
    post.post_id!=='linkedin-personal:'+match[2] || !account.id || !account.user_id ||
    account.author!=='urn:li:person:T8UqT3sdWD') return {state:'BINDING_REQUIRED',metrics:{}};
  if(!Array.isArray(account.scopes)||!account.scopes.includes('r_member_postAnalytics'))
    return {state:'SCOPE_REQUIRED',metrics:{}};
  const metrics={};
  const pairs=[['IMPRESSION','impressions'],['COMMENT','comments']];
  await Promise.all(pairs.map(async ([kind,key])=>{
    try{
      const response=await send({
        connected_account_id:account.id,user_id:account.user_id,method:'GET',
        endpoint:'https://api.linkedin.com/rest/memberCreatorPostAnalytics?q=entity&entity=('+
          match[1]+':'+encodeURIComponent(urn)+')&queryType='+kind+'&aggregation=TOTAL',
        parameters:[{type:'header',name:'Linkedin-Version',value:'202611'},
          {type:'header',name:'X-Restli-Protocol-Version',value:'2.0.0'}]
      });
      const rows=response?.data?.elements;
      if(response?.status!==200 || !Array.isArray(rows) || rows.length!==1)return;
      const row=rows[0],target=row.targetEntity,type=row.metricType;
      const metric=typeof type==='string'?type:
        type?.['com.linkedin.adsexternalapi.memberanalytics.v1.CreatorPostAnalyticsMetricTypeV1'];
      if(metric===kind && (target===urn || (target?.[match[1]]===urn && Object.keys(target).length===1)) &&
        !row.dateRange && Number.isSafeInteger(row.count) && row.count>=0)metrics[key]=row.count;
    }catch{ /* The other observations retain their own provenance. */ }
  }));
  return {state:['UNAVAILABLE','PARTIAL','OBSERVED'][Object.keys(metrics).length],metrics};
}
