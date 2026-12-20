export function nullableRank(value){
  return Number.isSafeInteger(value)&&value>0?value:null;
}
// Offline only. No provider request, spend permission or automatic retry.
export function planSerpPilot(rows,tariffMicros){
  const seen=new Set(),tasks=[];
  let totalMicros=0;
  for(const row of rows){
    if(typeof row.keyword!=='string'||row.attempted!==false) continue;
    const keyword=row.keyword.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
    if(!keyword||seen.has(keyword))continue;
    seen.add(keyword);
    const rank=nullableRank(row.position);
    const depth=rank===null?10:rank<=10?10:rank<=30?30:100;
    const cost=tariffMicros?.[depth];
    if(!Number.isSafeInteger(cost)||cost<1||totalMicros+cost>1000000)continue;
    totalMicros+=cost;
    tasks.push({keyword,depth,costMicros:cost});
    if(tasks.length===20)break;
  }
  return {tasks,totalMicros,spendAuthorized:false};
}
