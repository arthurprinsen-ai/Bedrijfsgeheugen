// Turns the every-frame measurement into evidence for the temporal judge.
// Calibrated 27 Dec 2026 on eight real Mira takes (largest change 0.004 to 0.042)
// and five spliced clips with visibly different shots (0.25 to 0.57).
// It can only ADD a rejection; it never approves and never changes a threshold.
export const MIRA_HARD_CUT_MIN=0.10;
const CONTRACT='mira-every-frame-cut-measurement-v1';

export function assessMiraCutEvidence(m){
  const pairs=Number(m?.frame_pairs),change=Number(m?.largest_change),at=Number(m?.largest_change_at);
  if(m?.contract!==CONTRACT||!Number.isInteger(pairs)||pairs<100||typeof m.largest_change!=='number'||
     !Number.isFinite(change)||change<0||change>1||!Number.isFinite(at))
    return {available:false,hard_cut:false,text:''};
  if(change>=MIRA_HARD_CUT_MIN)
    return {available:true,hard_cut:true,text:`Measurement on the original MP4: a hard cut was detected at ${at.toFixed(2)}s (change ${change.toFixed(4)}).`};
  return {available:true,hard_cut:false,text:`Measurement on the original MP4, not derived from these images: all ${pairs} consecutive frame pairs were compared. The largest change is ${change.toFixed(4)}. In calibration, uninterrupted takes stayed below 0.05 and cuts between visibly different shots measured 0.25 or higher. So no cut between visibly different shots is hidden between the sampled frames. This measurement can NOT detect a slow crossfade, a splice between near-identical frames, or an animated still photo: judge those from the images, conservatively.`};
}
