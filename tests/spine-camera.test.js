import test from 'node:test';
import assert from 'node:assert/strict';
import {spineCameraFor,spineSampleTimes} from '../src/adapters/spine-camera.js';

function timeline(times){
  return {frames:times.flatMap(t=>[t,0,0]),getFrameCount:()=>times.length,getFrameEntries:()=>3};
}
const bounds=(x,y,width=10,height=10)=>({x,y,width,height});

test('Stable Spine framing includes large motion at both ends and the middle',()=>{
  const camera=spineCameraFor(1,[],t=>bounds(1000+2000*Math.sin(Math.PI*t),40,256,256));
  const half=camera.extent/2;
  for(const t of [0,.5,1]){
    const b=bounds(1000+2000*Math.sin(Math.PI*t),40,256,256);
    assert.ok(camera.x-half<b.x&&camera.x+half>b.x+b.width);
    assert.ok(camera.y-half<b.y&&camera.y+half>b.y+b.height);
  }
  assert.equal(camera.samples,31);
});

test('Spine framing samples exact timeline keys as well as regular samples',()=>{
  const brief=.001;
  assert.ok(spineSampleTimes(1,[timeline([brief,.002])]).includes(brief));
  const camera=spineCameraFor(1,[timeline([brief,.002])],t=>bounds(t===brief?800:0,0));
  assert.ok(camera.x+camera.extent/2>810);
});

test('Spine sampling is bounded even for long animations with many timeline keys',()=>{
  const times=spineSampleTimes(120,[timeline(Array.from({length:20000},(_,i)=>i/500))]);
  assert.ok(times.length<=301);
  assert.equal(times[0],0);
  assert.equal(times.at(-1),120);
});

test('Spine framing ignores empty poses and uses declared bounds only if all poses empty',()=>{
  const empty=bounds(Infinity,Infinity,-Infinity,-Infinity);
  const view=spineCameraFor(1,[],t=>t===.5?bounds(130,50,40,20):empty,bounds(-200,-200,1000,1000));
  assert.equal(view.x,150);assert.equal(view.y,60);
  const fallback=spineCameraFor(1,[],()=>empty,bounds(-50,30,20,40));
  assert.equal(fallback.x,-40);assert.equal(fallback.y,50);
  const origin=spineCameraFor(1,[],()=>empty,empty);
  assert.equal(origin.x,0);assert.equal(origin.y,0);assert.equal(origin.extent,135);
});
