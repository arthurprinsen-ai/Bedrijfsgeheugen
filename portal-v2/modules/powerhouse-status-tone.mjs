// Original ONE BRAIN/Heartbeat statuses are observations, never display-only successes.
// Pure, read-only projection used by existing Portal V2 error, filter and timeline UI.
// Explicit denial and evidence-debt states outrank substrings such as "verified", "live"
// and "success": UNVERIFIED, NOT_LIVE and UNSUCCESSFUL must NEVER look green.
export function classifyPowerhouseTone(status, severity) {
  const s=String(status??'').trim().toLowerCase();
  const v=String(severity??'').trim().toLowerCase();
  const statusWords=s.split(/[^a-z0-9]+/).filter(Boolean);
  const severityWords=v.split(/[^a-z0-9]+/).filter(Boolean);
  const any=(words,terms)=>words.some(word=>terms.includes(word));
  const severe=['red','bad','critical','error','failed','failure','blocked','blocking','degraded','overdue','unhealthy','revoked','denied'];
  const caution=['amber','orange','yellow','warn','warning','pending','stale','open','queued','queue','missing','unverified','unproven','unconfirmed','undelivered','expired','invalid','unavailable','without','unfulfilled','unsuccessful','not','no','unknown_proof','skipped','partial'];
  if(any(severityWords,severe)||any(statusWords,severe)||
     s.includes('recovery_due')||s.includes('drift')||s.includes('not_live_verified'))return 'bad';
  // NOT_REQUIRED is an explicitly inapplicable step, not a warning or a success.
  if((s==='not_required'||s==='not_applicable')&&!v)return 'neutral';
  if(any(severityWords,caution)||any(statusWords,caution)||
     v.includes('warn')||s.includes('pending')||s.includes('stale')||
     s.includes('open')||s.includes('queue')||s.includes('missing')||
     s.includes('not_live')||s.includes('not_proven')||s.includes('proof_due'))
    return 'warn';
  if(any(statusWords,['success','successful','green','verified','live','proven','fulfilled','delivered','confirmed']))return 'good';
  return 'neutral';
}

// A recent refresh and a recent terminal event are separate facts.
export function liveObservation(event, now, unavailable=false) {
  const at=Date.parse(event?.occurredAt||'');
  const fresh=!unavailable && Number.isFinite(at) && at<=now && now-at<=7200000;
  const tone=classifyPowerhouseTone(event?.status,event?.severity);
  const proven=fresh && tone==='good' &&
    /^(?:(?:provider|live|delivery|execution)_)?(?:verified|proven|delivered|confirmed|fulfilled)$/i.test(String(event?.status||'').trim());
  return {fresh,proven,tone:tone==='bad'?'bad':!fresh?'warn':tone==='good'&&!proven?'neutral':tone};
}
