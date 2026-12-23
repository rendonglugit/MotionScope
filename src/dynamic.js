// Typed slot identities and portable, privacy-preserving dynamic test cases.
import {assert,pixelBudget,imageFrom} from './core.js';
import {assertRasterBlob,MAX_TEXTURE_PIXELS} from './raster-budget.js';
export const TEXT_BINDINGS=[['','未绑定'],['sender.name','发送者昵称'],['receiver.name','接收者昵称'],['room.title','房间名称'],['combo.count','连击数'],['custom.text','自定义文字']];
export const IMAGE_BINDINGS=[['','未绑定'],['sender.avatar','发送者头像'],['receiver.avatar','接收者头像'],['room.cover','房间封面'],['custom.image','自定义图片']];
export const PRESETS=[
 ['normal','常规中英'],['long','超长昵称'],['arabic','阿拉伯语 / RTL'],['emoji','Emoji / 组合字符'],['empty','空文字 / 缺省头像'],['wide','横向头像'],['tall','纵向头像']
];
const known=(v,list)=>list.some(([id])=>id===v);
export const slotKey=(id,type)=>JSON.stringify([String(id),type]);
const clean=(v,n=500)=>typeof v==='string'?v.slice(0,n):'';
const validDimension=n=>Number.isFinite(n)&&n>0&&n<=8192?Math.round(n):null;
export function inferBinding(id,type){
  const name=String(id).toLowerCase().replace(/[^a-z0-9]/g,'');
  const sender=/sender|senduser|imguser|textuser|savatar|snickname/.test(name);
  const receiver=/receiver|anchor|target|tavatar|tnickname/.test(name);
  if(type==='image'){
    if(sender)return 'sender.avatar';if(receiver)return 'receiver.avatar';if(/cover|room/.test(name))return 'room.cover';return '';
  }
  if(sender)return 'sender.name';if(receiver)return 'receiver.name';if(/combo|count|number/.test(name))return 'combo.count';if(/room|title/.test(name))return 'room.title';
  return '';
}
export function dynamicSlots(resources=[]){
  const slots=[],seen=new Set();
  for(const r of resources){
    if(r?.id===undefined||r.id===null)continue;
    for(const type of r.type==='imageText'?['image','text']:[r.type]){
      if(!['image','text'].includes(type))continue;
      const id=String(r.id),key=slotKey(id,type);if(seen.has(key))continue;seen.add(key);
      slots.push({...r,id,key,type,label:String(r.label??id),width:validDimension(r.width),height:validDimension(r.height),binding:inferBinding(id,type)});
    }
  }
  return slots;
}
export function normalizeOptions(input={},type){
  const o=input&&typeof input==='object'?input:{};
  if(type==='image')return {fit:['native','cover','contain','stretch'].includes(o.fit)?o.fit:'native',circle:o.circle===true};
  return {fontSize:Number.isFinite(o.fontSize)&&o.fontSize>=1&&o.fontSize<=512?o.fontSize:0,
    color:typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'',
    family:['native','Arial','sans-serif','serif','monospace','Noto Sans','Noto Sans Arabic'].includes(o.family)?o.family:'native',
    bold:o.bold===true,overflow:['native','shrink','ellipsis'].includes(o.overflow)?o.overflow:'native',direction:['auto','ltr','rtl'].includes(o.direction)?o.direction:'auto'};
}
export function createDynamicCase(){return {applied:new Map(),draft:new Map(),pending:new Map(),bindings:new Map(),preset:'normal'};}
export function normalizedBinding(value,type){return {name:known(value?.name,type==='image'?IMAGE_BINDINGS:TEXT_BINDINGS)?value.name:'',required:value?.required===true};}
export function bindingFor(caseState,slot){return caseState.bindings.get(slot.key)||{name:slot.binding||'',required:false};}
export function portableDynamic(caseState,slots){
  const result=[];
  for(const slot of slots){
    const binding=bindingFor(caseState,slot),applied=caseState.applied.get(slot.key),pending=caseState.pending.get(slot.key),item=applied||pending;
    const base={id:slot.id,type:slot.type,label:clean(slot.label,500),width:slot.width,height:slot.height,range:clean(slot.range,500),fit:clean(slot.fit,80),nativeId:typeof slot.nativeId==='number'||typeof slot.nativeId==='string'?slot.nativeId:null,binding,options:normalizeOptions(item?.options,slot.type)};
    if(item?.type==='text'){result.push({...base,status:'applied',value:clean(item.value,20000)});}
    else if(item?.type==='image'){
      result.push({...base,status:pending&&!applied?'pending':'applied',image:item.image?{...item.image}:null});
    }else result.push({...base,status:'default'});
  }
  return {version:1,preset:caseState.preset,slots:result};
}
export function normalizePortable(input,slots,legacy={}){
  const state=createDynamicCase(),byKey=new Map(slots.map(s=>[s.key,s]));
  if(input!==undefined&&input!==null)assert(input.version===1&&Array.isArray(input.slots)&&input.slots.length<=2000,'动态验收配置版本或槽位数量无效。');
  const rows=Array.isArray(input?.slots)?input.slots:Object.entries(legacy||{}).map(([id,v])=>({id,type:v?.type,value:v?.value,status:v?.type==='image'?'pending':'applied'}));
  if(known(input?.preset,PRESETS))state.preset=input.preset;
  const seen=new Set();for(const r of rows){
    if(!r||!['image','text'].includes(r.type))continue;
    const key=slotKey(r.id,r.type),slot=byKey.get(key);if(!slot){assert(!input||r.status==='default','动态验收配置包含当前素材无法识别的替换槽位。');continue;}assert(!seen.has(key),'动态验收配置包含重复槽位。');seen.add(key);
    const binding=normalizedBinding(r.binding||{name:slot.binding},slot.type);state.bindings.set(key,binding);
    const options=normalizeOptions(r.options,r.type);
    if(r.status==='default')continue;
    if(r.type==='text'&&typeof r.value==='string')state.applied.set(key,{id:slot.id,type:'text',value:clean(r.value,20000),options});
    if(r.type==='image'){
      const x=r.image,sha=typeof x?.sha256==='string'&&/^[0-9a-f]{64}$/i.test(x.sha256)?x.sha256.toLowerCase():'';
      const image={name:clean(x?.name,240),sha256:sha,size:Number.isSafeInteger(x?.size)&&x.size>=0&&x.size<=10*1024*1024?x.size:null,width:validDimension(x?.width),height:validDimension(x?.height),preset:known(x?.preset,PRESETS)?x.preset:null,variant:['sender','receiver','custom'].includes(x?.variant)?x.variant:'custom'};
      state.pending.set(key,{id:slot.id,type:'image',options,image});
    }
  }
  return state;
}
export function caseSummary(caseState,slots){
  const missing=slots.filter(s=>bindingFor(caseState,s).required&&!caseState.applied.has(s.key));
  return {applied:caseState.applied.size,draft:caseState.draft.size,pending:caseState.pending.size,missing};
}
export function imageFitRect(sw,sh,dw,dh,mode){
  assert([sw,sh,dw,dh].every(n=>Number.isFinite(n)&&n>0),'图片尺寸无效。');
  if(mode==='stretch')return {x:0,y:0,w:dw,h:dh};
  const scale=mode==='cover'?Math.max(dw/sw,dh/sh):Math.min(dw/sw,dh/sh),w=sw*scale,h=sh*scale;
  return {x:(dw-w)/2,y:(dh-h)/2,w,h};
}
export function effectiveFit(slot,options){
  if(options.fit!=='native')return options.fit;
  return slot.fit==='centerCrop'||slot.fit==='aspectFill'?'cover':slot.fit==='aspectFit'?'contain':slot.fit==='fitXY'||slot.fit==='scaleFill'?'stretch':'native';
}
export function hashBytes(buffer){return crypto.subtle.digest('SHA-256',buffer).then(d=>Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join(''));}
export function readDataURL(blob){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('图片读取失败。'));r.readAsDataURL(blob);});}
export async function imageInput(file,expected=null){
  assert(file.size<=10*1024*1024,'替换图片最大 10 MB。');assert(['image/png','image/jpeg','image/webp'].includes(file.type),'请选择 PNG / JPEG / WebP 图片。');
  await assertRasterBlob(file);
  const buffer=await file.arrayBuffer(),sha256=await hashBytes(buffer);
  if(expected?.sha256)assert(sha256===expected.sha256,'图片 SHA-256 与保存的验收案例不一致。若要换新图片，请先重置该槽。');
  const value=await readDataURL(file),img=await imageFrom(value);pixelBudget(img.naturalWidth,img.naturalHeight);
  return {value,image:{name:file.name,size:file.size,sha256,width:img.naturalWidth,height:img.naturalHeight}};
}
export function presetText(preset,binding){
  if(preset==='empty')return '';
  if(binding==='combo.count')return preset==='long'?'99999999':'520';
  const receiver=binding==='receiver.name';
  if(preset==='long')return receiver?'接收者超长昵称ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789':'发送者超长昵称｜带空格与1234567890 · 直播间守护者';
  if(preset==='arabic')return receiver?'المستلم أحمد ١٢٣':'مرحباً يا صديقي الجميل 🇸🇦';
  if(preset==='emoji')return receiver?'圆圆💫👩🏽‍💻🎉':'星光👨‍👩‍👧‍👦🇨🇳❤️‍🔥✨é';
  if(binding==='room.title')return '星光语音房 · Voice Room';
  return receiver?'Moon 月亮':'Star 星星';
}
export async function presetImage(preset,binding){
  const variant=binding==='receiver.avatar'?'receiver':binding==='sender.avatar'?'sender':'custom';
  const w=preset==='wide'?480:preset==='tall'?120:240,h=preset==='wide'?120:preset==='tall'?480:240;
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  ctx.fillStyle=preset==='empty'?'#657184':variant==='receiver'?'#b55c8e':'#4e79cd';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=4;ctx.strokeRect(5,5,w-10,h-10);
  const r=Math.min(w,h)*.23;ctx.fillStyle='#f9eddb';ctx.beginPath();ctx.arc(w/2,h*.38,r,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(w/2,h*.8,r*1.5,r,0,0,Math.PI*2);ctx.fill();
  // Four different edge markers reveal crop/stretch and aspect-ratio errors.
  ctx.fillStyle='#f3cb62';ctx.fillRect(0,0,12,12);ctx.fillStyle='#ec7682';ctx.fillRect(w-12,0,12,12);ctx.fillStyle='#67d4b2';ctx.fillRect(0,h-12,12,12);ctx.fillStyle='#ad90f2';ctx.fillRect(w-12,h-12,12,12);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));assert(blob,'无法生成测试图片。');
  const image=await imageInput(new File([blob],`synthetic-${preset}-${variant}.png`,{type:'image/png'}));image.image.preset=preset;image.image.variant=variant;return image;
}
export async function restorePresetImage(info){
  const binding=info.variant==='receiver'?'receiver.avatar':info.variant==='sender'?'sender.avatar':'custom.image';
  const made=await presetImage(info.preset,binding);
  // PNG encoding can differ across browser engines; don't falsely claim identical bytes.
  if(info.sha256&&made.image.sha256!==info.sha256)throw new Error('合成图片哈希与保存的案例不同，请重新应用测试预设或选择原图。');
  return made;
}
export async function prepareImage(item,slot){
  const options=normalizeOptions(item.options,'image'),fit=effectiveFit(slot,options);
  if(fit==='native'&&!options.circle)return item.value;
  const source=await imageFrom(item.value);
  const w=slot.width||source.naturalWidth,h=slot.height||source.naturalHeight;
  assert(w*h<=8*1024*1024&&w<=4096&&h<=4096,'适配输出尺寸超出 8MP / 4096px 预算。');
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  if(options.circle){ctx.beginPath();ctx.arc(w/2,h/2,Math.min(w,h)/2,0,2*Math.PI);ctx.clip();}
  const r=imageFitRect(source.naturalWidth,source.naturalHeight,w,h,fit==='native'?'cover':fit);ctx.drawImage(source,r.x,r.y,r.w,r.h);
  return c.toDataURL('image/png');
}
export function graphemes(str){return typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(str),s=>s.segment):Array.from(str);}
export function ellipsize(str,measure,width){if(measure(str)<=width)return str;if(measure('…')>width)return '';const list=graphemes(str);let lo=0,hi=list.length;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(measure(list.slice(0,mid).join('')+'…')<=width)lo=mid;else hi=mid-1;}return list.slice(0,lo).join('')+'…';}
export function prepareText(item,slot){
  const options=normalizeOptions(item.options,'text'),custom=options.fontSize||options.color||options.family!=='native'||options.bold||options.overflow!=='native'||options.direction!=='auto';
  let text=item.value,size=options.fontSize||slot.fontSize||Math.max(1,(slot.height||26)-4),family=options.family==='native'?(slot.fontFamily||'Arial'):options.family,color=options.color||slot.color||'#ffffff';
  if(custom&&slot.width&&typeof document!=='undefined'){
    const ctx=document.createElement('canvas').getContext('2d'),font=()=>`${options.bold||slot.bold?'bold ':''}${Math.max(1,size)}px "${family.replace(/["\\]/g,'')}"`;
    ctx.font=font();
    if(options.overflow==='shrink'){size=Math.max(1,Math.min(size,size*(slot.width-2)/Math.max(1,ctx.measureText(text).width)));ctx.font=font();}
    if(options.overflow==='ellipsis')text=ellipsize(text,t=>ctx.measureText(t).width,Math.max(0,slot.width-2));
  }
  return {...item,value:text,rawValue:item.value,options,custom:!!custom,fontSize:size,fontFamily:family,color,bold:options.bold||slot.bold===true,direction:options.direction};
}
export function rasterText(item,slot){
  const w=slot.width||128,h=slot.height||32;assert(w*h<=8*1024*1024,'文字槽像素超出预算。');
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  ctx.font=`${item.bold?'bold ':''}${item.fontSize}px "${item.fontFamily.replace(/["\\]/g,'')}"`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=item.color;ctx.direction=item.direction==='auto'?'inherit':item.direction;
  if(item.value)ctx.fillText(item.value,w/2,h/2);
  return c.toDataURL('image/png');
}
export async function prepareDynamic(applied,slots){
  const byKey=new Map(slots.map(s=>[s.key,s])),out=[];let size=0,pixels=0;assert(applied.size<=512,'单个素材最多同时应用 512 个动态槽位。');
  for(const [key,item] of applied){const slot=byKey.get(key);if(!slot)continue;
    if(item.type==='image'){size+=item.image?.size||0;assert(size<=40*1024*1024,'单个素材动态图片总大小上限 40 MB。');const options=normalizeOptions(item.options,'image'),fit=effectiveFit(slot,options),adapted=fit!=='native'||options.circle;pixels+=(adapted?(slot.width||item.image?.width||0):(item.image?.width||0))*(adapted?(slot.height||item.image?.height||0):(item.image?.height||0));assert(pixels<=MAX_TEXTURE_PIXELS,'单个素材动态图片解码总像素超过 32MP 预算。');out.push({...item,value:await prepareImage(item,slot),slot});}
    else out.push({...prepareText(item,slot),slot});
  }
  return out;
}

export function hasDynamicEdits(c){return !!c&&[c.applied,c.draft,c.pending,c.bindings].some(m=>m.size>0);}
export function appliedChanged(a,b){
  if(a.size!==b.size)return true;
  for(const [key,x] of a){const y=b.get(key);if(!y||x.type!==y.type||x.value!==y.value||JSON.stringify(normalizeOptions(x.options,x.type))!==JSON.stringify(normalizeOptions(y.options,y.type)))return true;}
  return false;
}
export const MAX_DYNAMIC_SESSION_BYTES=80*1024*1024;
export const MAX_DYNAMIC_CASE_BYTES=40*1024*1024;
// Bound retained source bytes before adding drafts, including across tabs/assets.
export function ensureDynamicBudget(cases){
  const all=new Set();let total=0;
  for(const c of cases){
    if(!c)continue;
    const local=new Set();let size=0;
    for(const map of [c.applied,c.draft])for(const item of map.values())if(item.type==='image'&&item.value&&!local.has(item.value)){
      local.add(item.value);const n=item.image?.size||Math.ceil(item.value.length*3/4);size+=n;
      if(!all.has(item.value)){all.add(item.value);total+=n;}
    }
    assert(size<=MAX_DYNAMIC_CASE_BYTES,'单份素材的已应用和待应用图片总大小超过 40 MB。');
  }
  assert(total<=MAX_DYNAMIC_SESSION_BYTES,'本次会话所有素材的动态图片总大小超过 80 MB，请先移除或重置不用的图片。');
}
