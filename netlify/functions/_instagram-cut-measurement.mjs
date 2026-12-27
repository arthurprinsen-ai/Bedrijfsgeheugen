// Compare EVERY consecutive frame pair of the original MP4 (ffmpeg scene score).
// This is raw measurement only; the temporal verifier decides what it means.
export const CUT_MEASUREMENT_CONTRACT='mira-every-frame-cut-measurement-v1';

// Same frame as an accurate "-ss" seek: the first frame at or after each second.
const pick=seconds=>`select='${seconds.map(s=>`gte(t,${s})*(isnan(prev_t)+lt(prev_t,${s}))`).join('+')}'`;
const fit=([w,h])=>`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`;

// Decode the clip ONCE for the measurement, the face-gated frames and the context
// frames. Seven separate seeks plus a measurement took 10 s of decoding and one of
// seven production calls hit the platform time limit (27 Dec 2026).
export function singlePassArgs(input,{fullSeconds,fullPattern,contextSeconds,contextPattern}){
  const image=['-fps_mode','passthrough','-q:v','2','-y'];
  return ['-hide_banner','-loglevel','error','-i',input,'-an','-filter_complex',
    `[0:v]split=3[a][b][c];[a]scale=270:480,select='gte(scene,0)',metadata=print:file=-[m];`+
    `[b]${pick(fullSeconds)},${fit([1080,1920])}[f];[c]${pick(contextSeconds)},${fit([540,960])}[x]`,
    '-map','[m]','-f','null','-','-map','[f]',...image,fullPattern,'-map','[x]',...image,contextPattern];
}

export function parseCutMeasurement(output='',durationSeconds=0){
  const samples=[];let at=null;
  for(const line of String(output).split(/\r?\n/)){
    const time=line.match(/pts_time:([\d.]+)/);
    if(time){at=Number(time[1]);continue;}
    const score=line.match(/lavfi\.scene_score=([\d.]+)/);
    if(score&&at!==null){samples.push([at,Number(score[1])]);at=null;}
  }
  const pairs=samples.slice(1); // the first frame has no predecessor
  const duration=Number(durationSeconds);
  // Incomplete decoding is no evidence: require the whole clip at 20+ fps.
  if(!(duration>0)||pairs.length<duration*20||samples[0][0]>0.1||samples.at(-1)[0]<duration-0.25)return null;
  const [largest_change_at,largest_change]=pairs.reduce((a,b)=>b[1]>a[1]?b:a);
  return {contract:CUT_MEASUREMENT_CONTRACT,frame_pairs:pairs.length,largest_change,largest_change_at};
}
