import {assert,pixelBudget,selectCompanion,ext,pathOf} from '../core.js';

// Read ISO BMFF box boundaries rather than scanning compressed video bytes for "vapc".
export function parseVapc(buffer) {
  const d=new DataView(buffer), found=[];
  const containers=new Set(['moov','udta','meta']);
  function walk(start,end,depth=0){
    assert(depth<=8,'MP4 元数据嵌套过深。');
    for(let p=start;p+8<=end;){
      let size=d.getUint32(p),header=8;
      const type=String.fromCharCode(...new Uint8Array(buffer,p+4,4));
      if(size===1){assert(p+16<=end,'MP4 扩展 box 头不完整。');const n=d.getBigUint64(p+8);assert(n<=BigInt(Number.MAX_SAFE_INTEGER),'MP4 box 过大。');size=Number(n);header=16;}
      if(size===0)size=end-p;
      assert(size>=header&&size<=end-p,'MP4 box 边界无效。');
      if(type==='vapc'){
        assert(size-header<=8*1024*1024,'VAP 内嵌配置过大。');
        try{found.push(JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,p+header,size-header)).replace(/\0+$/,'')));}
        catch{throw new Error('VAP 内嵌 vapc JSON 损坏。');}
      }else if(containers.has(type))walk(p+header+(type==='meta'?4:0),p+size,depth+1);
      p+=size;
    }
  }
  walk(0,buffer.byteLength);
  assert(found.length<=1,'MP4 包含多个 vapc 配置，无法安全选择。');
  return found[0]||null;
}
export function validateVap(config) {
  const i=config?.info;
  assert(i&&[i.w,i.h,i.videoW,i.videoH,i.f].every(n=>Number.isInteger(n)&&n>0)&&Number.isFinite(i.fps)&&i.fps>0&&i.fps<=120,'VAP 尺寸、帧数或帧率配置无效。');
  assert(Math.max(i.w,i.h,i.videoW,i.videoH)<=8192&&i.f<=1000000,'VAP 尺寸或帧数超出限制。');
  pixelBudget(i.w,i.h);pixelBudget(i.videoW,i.videoH);
  function rect(r,w,h){return Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=w&&r[1]+r[3]<=h;}
  assert(rect(i.rgbFrame,i.videoW,i.videoH)&&rect(i.aFrame,i.videoW,i.videoH),'VAP RGB / Alpha 区域超出视频边界。');
  assert(config.src===undefined||Array.isArray(config.src)&&config.src.length<=64,'VAP 动态资源配置无效或数量超限。');
  assert(config.frame===undefined||Array.isArray(config.frame)&&config.frame.length<=i.f,'VAP 帧配置无效。');
  // Upstream accepts fusion tags as top-level constructor options; reserve runtime keys.
  const reserved=new Set(['__proto__','constructor','prototype','container','src','config','width','height','fps','mute','loop','accurate','preload','autoplay','onerror','onload','onLoadError','onDestory','precache','fontStyle','fontColor','fontSize','type','video','gl','options','srcData']);
  const tags=new Set(),ids=new Set(),frameIndices=new Set();let sourcePixels=0;
  for(const s of config.src||[]){assert(typeof s.srcTag==='string'&&s.srcTag.length>0&&s.srcTag.length<=256&&!reserved.has(s.srcTag)&&!tags.has(s.srcTag),'VAP 动态资源 tag 无效或与播放器配置冲突。');tags.add(s.srcTag);assert(['img','txt'].includes(s.srcType)&&(typeof s.srcId==='string'||Number.isInteger(s.srcId))&&!ids.has(String(s.srcId))&&Number.isInteger(s.w)&&Number.isInteger(s.h)&&s.w>0&&s.h>0&&s.w<=8192&&s.h<=8192,'VAP 动态资源定义无效。');ids.add(String(s.srcId));sourcePixels+=s.w*s.h;assert(sourcePixels<=60*1024*1024,'VAP 动态资源像素超出预算。');}
  for(const f of config.frame||[]){assert(Number.isInteger(f.i)&&f.i>=0&&f.i<i.f&&!frameIndices.has(f.i)&&Array.isArray(f.obj)&&f.obj.length<=64,'VAP 帧索引或融合项无效。');frameIndices.add(f.i);for(const o of f.obj){assert(ids.has(String(o.srcId))&&Array.isArray(o.frame)&&o.frame.length===4&&o.frame.every(Number.isFinite)&&o.frame[2]>0&&o.frame[3]>0&&rect(o.mFrame,i.videoW,i.videoH),'VAP 融合帧区域或资源引用无效。');}}
  return config;
}
export async function resolveVap(file,files,format='auto'){
  if(format==='YYEVA')return null;
  const embedded=parseVapc(await file.arrayBuffer());
  if(embedded)return {data:validateVap(embedded),source:'MP4 内嵌 vapc'};
  const configs=[];
  for(const f of files.filter(f=>ext(f.name)==='json')){
    try{const data=JSON.parse(await f.text());if(data.info?.rgbFrame)configs.push({file:f,data});}catch{}
  }
  // Same-name sidecar wins; the single-file fallback is explicit VAP only.
  const candidates=configs.map(c=>c.file);
  const same=candidates.filter(f=>pathOf(f).replace(/\.[^.]+$/,'')===pathOf(file).replace(/\.[^.]+$/,''));
  assert(same.length<=1,'VAP 同名配置冲突，请单独导入素材包。');
  const chosen=same[0]||(format==='VAP'?selectCompanion(file,candidates,files.filter(f=>ext(f.name)==='mp4')):null);
  if(!chosen)return null;
  return {data:validateVap(configs.find(c=>c.file===chosen).data),source:pathOf(chosen)};
}
