import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateLottie,validateMeta,findLocal,expandFiles,reconcileTimeline,normalizeSettings,selectCompanion,manifestPath,computeStageLayout,computeContainerMediaTransform,DEVICE_PRESETS} from '../src/core.js';
import {parseVapc,validateVap,resolveVap} from '../src/adapters/vap-config.js';
import {demoData} from '../src/demo.js';
const sample=async name=>new File([await readFile(new URL('../public/samples/'+name,import.meta.url))],name);
test('invalid Lottie metadata is rejected before rendering',()=>{
  const valid=demoData();validateLottie(valid);
  for(const w of ['<b>unsafe</b>',NaN,0,100000])assert.throws(()=>validateLottie({...valid,w}));
  assert.throws(()=>validateLottie({...valid,fr:0}));assert.throws(()=>validateLottie({...valid,op:valid.ip}));
  assert.throws(()=>validateMeta({width:100,height:100,fps:Infinity,frames:10,duration:1}));
});
test('duplicate exact dependency path must be ambiguous, never select first',()=>{
  const a={name:'a.png',localPath:'bundle/a.png'},b={name:'a.png',localPath:'bundle/a.png'};
  assert.throws(()=>findLocal([a,b],'a.png','bundle/main.json'),/同路径/);
  assert.equal(findLocal([a,{name:'a.png',localPath:'other/a.png'}],'a.png','bundle/main.json'),a);
});
test('archives and sequential imports get independent scopes even with the same path',async()=>{
  const {default:JSZip}=await import('jszip');
  async function zip(content){const z=new JSZip();z.file('a.png',content);return new File([await z.generateAsync({type:'uint8array'})],'same.zip');}
  const list=await expandFiles([await zip('first'),await zip('second')]);
  assert.notEqual(list[0].importScope,list[1].importScope);assert.equal(list[0].localPath,list[1].localPath);
  const other=await expandFiles([new File(['x'],'a.png')]);assert.notEqual(other[0].importScope,list[0].importScope);
});
test('VAP embedded sample uses real ISO BMFF vapc; YYEVA does not',async()=>{
  const vap=await sample('vap-gift.mp4'),yy=await sample('yyeva-gift.mp4');
  const config=parseVapc(await vap.arrayBuffer());validateVap(config);assert.equal(config.info.f,200);
  assert.equal((await resolveVap(vap,[vap])).source,'MP4 内嵌 vapc');assert.equal(parseVapc(await yy.arrayBuffer()),null);
  assert.equal(await resolveVap(yy,[yy]),null);
});
test('VAP parser rejects corrupt box and ignores bytes inside media payload',()=>{
  const a=new Uint8Array(16);new DataView(a.buffer).setUint32(0,16);a.set(new TextEncoder().encode('mdatvapc'),4);
  assert.equal(parseVapc(a.buffer),null);new DataView(a.buffer).setUint32(0,99);assert.throws(()=>parseVapc(a.buffer),/边界/);
});
test('VAP invalid geometry and reserved tags rejected',async()=>{
  const c=parseVapc(await (await sample('vap-gift.mp4')).arrayBuffer());
  assert.throws(()=>validateVap({...c,info:{...c.info,rgbFrame:[0,0,999999,10]}}),/边界/);
  assert.throws(()=>validateVap({...c,src:[{srcTag:'src',srcType:'txt'}]}),/冲突/);
});
test('sidecar selection respects folder, ambiguity and primary identity',()=>{
  const a={name:'a.mp4',localPath:'one/a.mp4'},b={name:'a.json',localPath:'one/a.json'},c={name:'a.json',localPath:'two/a.json'};
  assert.equal(selectCompanion(a,[c,b]),b);assert.equal(selectCompanion(a,[c]),undefined);
  assert.throws(()=>selectCompanion(a,[b,{...b}]),/冲突/);
});
test('duration change drops invalid range; saved grid uses new duration',()=>{
  assert.deepEqual(reconcileTimeline({time:.8,rangeStart:.75,rangeEnd:.95},1/24,{reset:true}),{time:0,rangeStart:0,rangeEnd:null});
  const s=normalizeSettings({time:.5,rangeStart:.25,rangeEnd:.75},1);
  assert.equal(s.time,.5);assert.equal(s.rangeStart,.25);assert.equal(s.rangeEnd,.75);
});

test('bundled dependencies cannot silently borrow resources from another folder',()=>{
  const misplaced={name:'avatar.png',localPath:'other/avatar.png'};
  assert.equal(findLocal([misplaced],'avatar.png','bundle/main.json'),undefined);
  const relative={name:'avatar.png',localPath:'bundle/images/avatar.png'};
  assert.equal(findLocal([relative],'../images/avatar.png','bundle/animations/main.json'),relative);
  assert.equal(findLocal([relative],'../../../../images/avatar.png','bundle/animations/main.json'),undefined);
});
test('config manifest paths survive normal archive/folder renaming',()=>{
  const main={name:'main.json',localPath:'zip1/anim/main.json'},img={name:'avatar.png',localPath:'zip1/img/avatar.png'};
  assert.equal(manifestPath(img,main),'../img/avatar.png');
  assert.equal(manifestPath({...img,localPath:'zip2/img/avatar.png'},{...main,localPath:'zip2/anim/main.json'}),'../img/avatar.png');
});
test('stage layout decouples workbench canvas, animation container, and intrinsic media size',()=>{
  const fixed=computeStageLayout({availableWidth:800,availableHeight:640,canvasWidth:750,canvasHeight:1334,containerWidth:150,containerHeight:150,mediaWidth:150,mediaHeight:150,zoom:'fit'});
  assert.equal(fixed.hasCanvas,true);assert.equal(fixed.boardW,750);assert.equal(fixed.boardH,1334);
  assert.ok(Math.abs(fixed.viewScale-640/1334)<1e-6);
  assert.equal(fixed.containerX,300);assert.equal(fixed.containerY,592);
  const placed=computeStageLayout({availableWidth:800,availableHeight:640,canvasWidth:750,canvasHeight:1334,containerX:58,containerY:205,containerWidth:200,containerHeight:200,mediaWidth:512,mediaHeight:512,zoom:'1'});
  assert.equal(placed.viewScale,1);assert.equal(placed.scaledW,750);assert.equal(placed.scaledH,1334);
  assert.equal(placed.containerX,58);assert.equal(placed.containerY,205);assert.equal(placed.containerW,200);
  const auto=computeStageLayout({availableWidth:800,availableHeight:640,mediaWidth:512,mediaHeight:512,zoom:'fit'});
  assert.equal(auto.hasCanvas,false);assert.equal(auto.boardW,512);assert.equal(auto.containerX,0);
  const inspectMode=computeStageLayout({stageMode:'inspect',availableWidth:800,availableHeight:640,canvasWidth:750,canvasHeight:1334,containerX:58,containerY:205,containerWidth:200,containerHeight:200,mediaWidth:512,mediaHeight:512,zoom:'fit'});
  assert.equal(inspectMode.hasCanvas,false);assert.equal(inspectMode.boardW,512);assert.equal(inspectMode.containerW,512);assert.equal(inspectMode.containerX,0);
  const s=normalizeSettings({background:'room',device:'iphone16pro',containerX:58,containerY:-20,containerWidth:300,containerHeight:400,containerFit:'cover'},2);
  assert.equal(s.stageMode,'phone');assert.equal(s.background,'room');assert.equal(s.device,'iphone16pro');
  assert.equal(s.canvasWidth,DEVICE_PRESETS.iphone16pro.width);assert.equal(s.canvasHeight,DEVICE_PRESETS.iphone16pro.height);
  assert.equal(s.containerX,58);assert.equal(s.containerY,-20);assert.equal(s.containerWidth,300);assert.equal(s.containerHeight,400);assert.equal(s.containerFit,'cover');
  assert.equal(normalizeSettings({device:'none',canvasWidth:500,canvasHeight:500},2).stageMode,'inspect');
});
test('container media transform decouples container aspect from intrinsic asset size',()=>{
  assert.deepEqual(computeContainerMediaTransform(750,1624,750,1334,'contain'),{scaleX:1,scaleY:1});
  assert.ok(Math.abs(computeContainerMediaTransform(750,1624,750,1334,'cover').scaleX-1624/1334)<1e-6);
  const fill=computeContainerMediaTransform(300,600,150,150,'fill');
  assert.deepEqual(fill,{scaleX:2,scaleY:4});
});
