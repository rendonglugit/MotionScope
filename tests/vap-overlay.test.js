import test from 'node:test';
import assert from 'node:assert/strict';
import {createVapDraw,maxVapOverlays,validateVapGpuBudget,vapFragmentSource,VAP_OVERLAY_STRIDE} from '../src/adapters/vap-draw.js';

function fixture(textureMap={avatar:1}) {
  const uploads=[];
  const gl={TEXTURE0:0,TEXTURE_2D:1,RGB:2,UNSIGNED_BYTE:3,COLOR_BUFFER_BIT:4,TRIANGLE_STRIP:5,getUniformLocation:()=>7,uniform4fv:(_l,a)=>uploads.push([...a]),activeTexture(){},bindTexture(){},clear(){},texImage2D(){},drawArrays(){}};
  const config={info:{videoW:128,videoH:64,rgbFrame:[0,0,64,64],f:3},frame:[{i:0,obj:[
    {srcId:'avatar',frame:[0,0,16,16],mFrame:[64,0,16,16]},
    {srcId:'avatar',frame:[20,20,16,16],mFrame:[80,0,16,16]},
  ]},{i:1,obj:[{srcId:'avatar',frame:[0,0,16,16],mFrame:[64,0,16,16]}]}]};
  return {config,uploads,player:{gl,vapFrameParser:{config,textureMap,srcData:{avatar:{}}},program:{},video:{},options:{fps:30},videoTexture:{}}};
}

test('one VAP texture is drawn at every occurrence, preserving mask and order',()=>{
  const {config,player,uploads}=fixture();
  assert.equal(maxVapOverlays(config),2);
  const draw=createVapDraw(player);
  draw(0);draw(1/30);draw(2/30);
  assert.equal(uploads[0].length,2*VAP_OVERLAY_STRIDE);
  assert.deepEqual([uploads[0][8],uploads[0][20]],[1,1]);
  assert.deepEqual(uploads[0].slice(0,8),[0,.125,.75,1,.5,.625,.75,1]);
  assert.deepEqual(uploads[0].slice(12,20),[.15625,.28125,.4375,.6875,.625,.75,.75,1]);
  assert.ok(uploads[1].slice(12).every(v=>v===0));
  assert.ok(uploads[2].every(v=>v===0));
});

test('shader allocates three uniform rows per occurrence, not a sampler per occurrence',()=>{
  const shader=vapFragmentSource(1,2);
  assert.match(shader,/uniform vec4 image_pos\[6\]/);
  assert.match(shader,/i < 6; i \+= 3/);
  assert.match(shader,/uniform sampler2D u_image1;/);
  assert.doesNotMatch(shader,/uniform sampler2D u_image2;/);
  assert.doesNotMatch(vapFragmentSource(0,0),/image_pos/);
  assert.throws(()=>vapFragmentSource(0,1),/缺少纹理/);
});

test('VAP refuses GPU budgets that cannot render every overlay',()=>{
  const gl={MAX_TEXTURE_IMAGE_UNITS:1,MAX_COMBINED_TEXTURE_IMAGE_UNITS:2,MAX_FRAGMENT_UNIFORM_VECTORS:3,getParameter:k=>({1:8,2:8,3:16})[k]};
  assert.doesNotThrow(()=>validateVapGpuBudget(gl,1,4));
  assert.throws(()=>validateVapGpuBudget(gl,1,5),/片元 uniform/);
  assert.throws(()=>validateVapGpuBudget(gl,8,1),/纹理单元/);
  assert.throws(()=>createVapDraw(fixture({}).player),/缺少纹理/);
});
