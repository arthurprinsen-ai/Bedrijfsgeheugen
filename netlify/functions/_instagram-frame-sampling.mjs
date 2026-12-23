// A START sample must reflect the actual first decoded frame (t=0), not a later
// 250ms frame. This only changes evidence sampling; approval remains downstream.
export function instagramFrameSamplePoints(duration) {
  const seconds=Number(duration);
  if(!Number.isFinite(seconds)||seconds<=0||seconds>60)
    throw new RangeError('INVALID_VIDEO_DURATION');
  return [
    ['start',0],
    ['middle',Math.max(0.05,seconds*0.5)],
    ['end',Math.max(0.05,seconds-0.25)]
  ];
}

// Extra frames for the TEMPORAL continuity judge only. They are never face-gated
// and never replace start/middle/end; the 0.90 face threshold stays on those three.
export function instagramTemporalContextSamplePoints(duration) {
  const seconds=Number(duration);
  if(!Number.isFinite(seconds)||seconds<=0||seconds>60)
    throw new RangeError('INVALID_VIDEO_DURATION');
  return [0.15,0.3,0.65,0.85].map((f,i)=>[`context_${i+1}`,Number((seconds*f).toFixed(2))]);
}
