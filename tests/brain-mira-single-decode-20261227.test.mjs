import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {singlePassArgs,parseCutMeasurement} from '../netlify/functions/_instagram-cut-measurement.mjs';

const plan=dir=>({fullSeconds:[0,4,7.75],fullPattern:join(dir,'full-%d.jpg'),contextSeconds:[1.2,2.4,5.2,6.8],contextPattern:join(dir,'context-%d.jpg')});

test('the clip is opened once and every sample point is requested',()=>{
 const args=singlePassArgs('clip.mp4',plan('/x'));
 assert.equal(args.filter(a=>a==='-i').length,1);
 assert.ok(!args.includes('-ss'));
 for(const s of [0,4,7.75,1.2,2.4,5.2,6.8])assert.ok(args.join(' ').includes(`gte(t,${s})`));
});
const ffmpeg=spawnSync('ffmpeg',['-version']).status===0;
test('one decode yields seven images and finds a real cut',{skip:!ffmpeg},()=>{
 const dir=mkdtempSync(join(tmpdir(),'mira-pass-')),clip=join(dir,'c.mp4');
 const make=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc=s=270x480:r=24:d=4','-f','lavfi','-i','mandelbrot=s=270x480:r=24','-filter_complex','[1:v]trim=duration=4,setpts=PTS-STARTPTS[b];[0:v][b]concat=n=2:v=1','-y',clip]);
 assert.equal(make.status,0,String(make.stderr));
 const run=spawnSync('ffmpeg',singlePassArgs(clip,plan(dir)),{maxBuffer:1e7});
 assert.equal(run.status,0,String(run.stderr));
 for(const f of ['full-1','full-2','full-3','context-1','context-2','context-3','context-4'])assert.ok(existsSync(join(dir,f+'.jpg')),f);
 assert.ok(!existsSync(join(dir,'full-4.jpg')));
 const m=parseCutMeasurement(String(run.stdout),8);
 assert.ok(m.largest_change>0.1);assert.ok(Math.abs(m.largest_change_at-4)<0.1);
});
