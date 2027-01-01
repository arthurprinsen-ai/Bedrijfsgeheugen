// A recorded NO_PUBLISH decision ends the day for this channel. No heartbeat or
// deadline check may reopen it or call it missed. An incomplete decision does not count.
export function noPublishDecisionHeld(obligation){
  const evidence=obligation?.evidence;
  return obligation?.status==='SKIPPED'&&evidence?.decision==='NO_PUBLISH'&&
    String(evidence?.veto?.active??'false')==='true'&&
    Boolean(String(evidence?.decision_code??'').trim());
}
