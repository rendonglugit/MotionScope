import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {expandFiles} from '../src/core.js';
import {planImports,ensureSessionBudget,MAX_SESSION_BYTES} from '../src/import-planner.js';
import {normalizeReview,invalidateReview,hasReviewEdits} from '../src/review.js';
import {createDynamicCase,hasDynamicEdits,ensureDynamicBudget,appliedChanged} from '../src/dynamic.js';
import {rasterDimensions,assertRasterDimensions,assertRasterBlob} from '../src/raster-budget.js';
const asset=async name=>new File([await readFile(new URL('../public/samples/'+name,import.meta.url))],name);
const json=(name,data)=>new File([JSON.stringify(data)],name,{type:'application/json'});

test('independent animation primaries do not inherit unrelated files from same multi-selection',async()=>{
  const a=await asset('starlight.json'),b=new File([await a.arrayBuffer()],'another.json');
  const {plans}=await planImports(await expandFiles([a,b]));
  assert.deepEqual(plans.map(p=>p.bundle.map(f=>f.name)),[['starlight.json'],['another.json']]);
  assert.equal(plans[0].importBundle.length,2);
});
test('Spine atlas and texture stay with owner, and VAP sidecar stays with matching MP4',async()=>{
  const names=['scope-mascot.json','scope-mascot.atlas','scope-mascot.png','starlight.json','vap-gift.mp4','vap-gift.json'];
  const {plans}=await planImports(await expandFiles(await Promise.all(names.map(asset))));
  assert.deepEqual(plans.map(p=>p.bundle.map(f=>f.name)),[['scope-mascot.json','scope-mascot.atlas','scope-mascot.png'],['starlight.json'],['vap-gift.mp4','vap-gift.json']]);
  assert.ok(plans.every(p=>!p.dependencyError));
});
test('Lottie image assets resolve only to matching local paths and report is separated',async()=>{
  const a=json('a.json',{layers:[],fr:30,w:100,assets:[{p:'photo.png',u:''}]}),b=json('b.json',{layers:[],fr:30,w:100});
  const image=new File(['data'],'photo.png'),report=json('a.report.json',{kind:'motionscope-config',schemaVersion:2});
  const {plans,records}=await planImports(await expandFiles([a,b,image,report]));
  assert.deepEqual(plans.map(p=>p.bundle.map(f=>f.name)),[['a.json','photo.png'],['b.json']]);
  assert.equal(records.length,1);
});
test('session source memory budget counts shared file references once',()=>{
  const huge={size:MAX_SESSION_BYTES};
  assert.equal(ensureSessionBudget([{bundle:[huge]},{bundle:[huge]}]).size,MAX_SESSION_BYTES);
  assert.throws(()=>ensureSessionBudget([{bundle:[huge]}],[{size:1}]),/500 MB/);
});
test('applied dynamic changes invalidate affected checks but preserve spec and past marks',()=>{
  const r=normalizeReview({checks:{spec:'pass',alpha:'pass',loop:'pass',dynamic:'pass',scene:'pass',device:'pass'},marks:[{time:0,frame:0,context:'x',note:'issue'}]});
  assert.equal(invalidateReview(r,'dynamic'),5);
  assert.equal(r.checks.spec,'pass');assert.equal(r.checks.dynamic,'pending');assert.equal(r.checks.device,'pending');assert.equal(r.marks.length,1);assert.ok(hasReviewEdits(r));
});
test('dynamic draft-only removal guard and aggregate dynamic image limit',()=>{
  const c=createDynamicCase(),d=createDynamicCase(),e=createDynamicCase();
  c.draft.set('a',{type:'image',value:'a',image:{size:40*1024*1024}});
  d.applied.set('b',{type:'image',value:'b',image:{size:40*1024*1024}});
  e.draft.set('c',{type:'image',value:'c',image:{size:1}});
  assert.ok(hasDynamicEdits(c));assert.doesNotThrow(()=>ensureDynamicBudget([c,d]));assert.throws(()=>ensureDynamicBudget([c,d,e]),/80 MB/);
  assert.equal(appliedChanged(c.applied,d.applied),true);assert.equal(appliedChanged(d.applied,new Map(d.applied)),false);
});
test('raster headers preflight sizes before decode, including too-large compressed images',async()=>{
  for(const n of ['scope-mascot.png','sparkle.gif','sparkle.webp','sparkle.apng']){
    const {width,height}=await assertRasterBlob(await asset(n));assert.ok(width>0&&height>0);
  }
  const png=new Uint8Array(await (await asset('scope-mascot.png')).arrayBuffer()).slice(0,24);
  new DataView(png.buffer).setUint32(16,8192);new DataView(png.buffer).setUint32(20,8192);
  assert.equal(rasterDimensions(png).width,8192);assert.throws(()=>assertRasterDimensions(png),/16MP/);
  const jpeg=Uint8Array.from([255,216,255,192,0,8,8,0,10,0,20,1]);
  assert.deepEqual(rasterDimensions(jpeg),{width:20,height:10,format:'JPEG'});
});

test('Spine A/B comparison uses projection not just matching canvas size',async()=>{
  const {comparisonReason}=await import('../src/review.js');
  const frame={format:'Spine',width:720,height:720,name:'a',time:0,frame:0,framing:{x:0,y:0,extent:100}};
  assert.equal(comparisonReason(frame,{...frame,framing:{...frame.framing,x:50}}),'framing');
  assert.equal(comparisonReason(frame,{...frame,framing:{...frame.framing}}),null);
  assert.equal(comparisonReason(frame,{...frame,format:'Lottie'}),'framing');
  const r=normalizeReview({comparisons:[{baseline:frame,current:{...frame,framing:{...frame.framing,x:50}},percent:25}]});
  assert.equal(r.comparisons[0].percent,null);
  assert.equal(r.comparisons[0].reason,'framing');
});
