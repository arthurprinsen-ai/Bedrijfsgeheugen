export const reserve='select generation,revision from delivery_control.reserve_promotion($1,$2,$3,$4,$5,$6,$7,$8)';
export const loadIntent=`select i.repository,r.state,i.generation,i.revision,i.holder,i.pr_number as "prNumber",
 i.head_sha as head,i.main_sha as main,i.branch,i.obligation,i.commit_sha as commit,i.tree_sha as tree,
 i.manifest_digest as "manifestSha256",i.intent_digest as "intentDigest"
 from delivery_control.promotion_prewrite_intent i join delivery_control.promotion_reservation r
 using(repository,generation,revision) where i.repository=$1 and r.state='prewrite_pending'`;
export const reviewedStatements=Object.freeze([reserve,loadIntent]);
