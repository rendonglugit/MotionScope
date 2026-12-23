import {assert,canvasIn,findLocal,imageFrom,resourceURL,validateLottie,validateMeta,pixelBudget} from '../core.js';
import {slotKey} from '../dynamic.js';
import {assertRasterBlob,assertRasterDataURL,MAX_TEXTURE_PIXELS} from '../raster-budget.js';
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const asHex=rgb=>Array.isArray(rgb)?'#'+rgb.slice(0,3).map(n=>Math.max(0,Math.min(255,Math.round(n*255))).toString(16).padStart(2,'0')).join(''):'';
const same=(a,b)=>a&&b&&a.value===b.value&&JSON.stringify(a.options)===JSON.stringify(b.options);

export async function lottieAdapter(file,files,host,urls){
  const {default:lottie}=await import('lottie-web/build/player/lottie_light');
  const original=JSON.parse(await file.text());validateLottie(original);
  let texturePixels=0;const account=size=>{texturePixels+=size.width*size.height;assert(texturePixels<=MAX_TEXTURE_PIXELS,'Lottie 图片资源总像素超过 32MP 预算。');};
  for(const asset of original.assets||[]){
    if(!asset.p)continue;
    assert(typeof asset.p==='string'&&(asset.u===undefined||typeof asset.u==='string'),'Lottie 图片路径无效。');
    if(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(asset.p)){account(assertRasterDataURL(asset.p));continue;}
    const local=findLocal(files,(asset.u||'')+asset.p,file.localPath||file.name);
    assert(local,`缺少图片 ${asset.u||''}${asset.p}。请同时导入图片或 ZIP。外部链接不会自动请求。`);
    account(await assertRasterBlob(local));asset.p=resourceURL(local,urls);asset.u='';asset.e=1;
  }
  const warnings=[];
  for(const font of original.fonts?.list||[]){if(font.fPath)warnings.push(`字体 ${font.fFamily} 使用系统字体替代，请在本机安装原字体。`);font.fPath='';font.fOrigin='n';}
  if(original.chars?.length)warnings.push('包含导出字形；替换文字可能缺字。');
  warnings.push('使用无表达式 SVG 播放器；文字替换会修改该文字层所有文字关键帧，复杂预合成的可见时间为局部时间。');
  const fonts=original.fonts?.list||[],resources=[],textLayers=new Map();
  function walk(layers,assetId=null){
    for(const [i,l] of (layers||[]).entries()){
      if(l.ty!==5||!l.t?.d?.k?.length)continue;
      const id=`${assetId??'root'}/${i}`,doc=l.t.d.k[0]?.s||{},font=fonts.find(f=>f.fName===doc.f);
      textLayers.set(id,{assetId,index:i});
      resources.push({id,type:'text',label:l.nm||`文字 ${i}`,value:doc.t??'',width:doc.sz?.[0],height:doc.sz?.[1],fontSize:doc.s,fontFamily:font?.fFamily,color:asHex(doc.fc),range:`${l.ip??0}–${l.op??original.op}F${assetId?'（预合成局部）':''}`,policy:'预览修改文字层；不等同 Android KeyPath 回调'});
    }
  }
  walk(original.layers);for(const asset of original.assets||[])if(asset.layers)walk(asset.layers,asset.id);
  for(const a of original.assets||[])if(a.p)resources.push({id:String(a.id),type:'image',label:String(a.id),width:a.w,height:a.h,policy:'图片资产；同 ID 的引用会一起替换'});
  let anim,last=0,lastFrame=-1,applied=original;
  async function build(data){
    anim?.destroy();host.replaceChildren();anim=lottie.loadAnimation({container:host,renderer:'svg',autoplay:false,loop:false,animationData:structuredClone(data),rendererSettings:{progressiveLoad:false}});
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Lottie 加载超时。')),10000);anim.addEventListener('DOMLoaded',()=>{clearTimeout(timer);resolve();});anim.addEventListener('data_failed',()=>{clearTimeout(timer);reject(new Error('Lottie 资源加载失败。'));});});
    anim.setSubframe(false);lastFrame=Math.floor(last*original.fr+1e-6);anim.goToAndStop(lastFrame,true);
  }
  try{await build(original);}catch(e){anim?.destroy();throw e;}
  async function replaceBatch(items){
    const data=structuredClone(original);
    for(const item of items){
      if(item.type==='image'){const a=data.assets?.find(a=>String(a.id)===item.id&&a.p);assert(a,'未识别的图片资源。');a.p=item.value;a.u='';a.e=1;}
      else{
        const l=textLayers.get(item.id);assert(l,'未识别的文字层。');
        const layer=(l.assetId===null?data.layers:data.assets.find(a=>a.id===l.assetId)?.layers)?.[l.index];assert(layer,'文字层不存在。');
        for(const k of layer.t.d.k){
          k.s.t=item.value;
          if(item.options.fontSize||item.options.overflow!=='native')k.s.s=item.fontSize;
          if(item.options.color)k.s.fc=rgb(item.color).map(n=>n/255);
          if(item.options.family!=='native'||item.options.bold){
            data.fonts??={list:[]};data.fonts.list??=[];
            const family=item.fontFamily,style=item.bold?'Bold':'Regular',name=`MotionScope-${family}-${style}`;
            if(!data.fonts.list.some(f=>f.fName===name))data.fonts.list.push({fName:name,fFamily:family,fStyle:style,fOrigin:'n',ascent:75});
            k.s.f=name;
          }
        }
      }
    }
    try{await build(data);applied=data;}catch(e){try{await build(applied);}catch{e.fatal=true;}throw e;}
  }
  return {meta:{format:'Lottie',width:original.w,height:original.h,fps:original.fr,frames:Math.ceil(original.op-original.ip),duration:(original.op-original.ip)/original.fr,frameSource:'文件声明',runtime:'lottie-web 5.13.0 · SVG light',layers:original.layers.length},resources,warnings,markers:original.markers||[],
    seek:async t=>{last=t;const frame=Math.min(Math.ceil(original.op-original.ip)-1,Math.floor(t*original.fr+1e-6));if(frame!==lastFrame){anim.goToAndStop(frame,true);lastFrame=frame;}},
    replaceBatch,snapshot:()=>({svg:host.querySelector('svg')}),destroy:()=>anim.destroy()};
}

let pagPromise;
function vectorArray(v){
  if(Array.isArray(v)||ArrayBuffer.isView(v))return Array.from(v);
  if(typeof v?.size==='function'&&typeof v?.get==='function'){const a=[];for(let i=0;i<v.size();i++)a.push(v.get(i));v.delete?.();return a;}
  return [];
}
const colorHex=c=>c?`#${[c.red,c.green,c.blue].map(n=>Math.max(0,Math.min(255,Math.round(n||0))).toString(16).padStart(2,'0')).join('')}`:'';
export async function pagAdapter(file,files,host,urls){
  const [{PAGInit},{default:wasmURL}]=await Promise.all([import('libpag'),import('libpag/lib/libpag.wasm?url')]);
  let PAG;try{PAG=await(pagPromise??=PAGInit({locateFile:()=>wasmURL}));}catch(e){pagPromise=null;throw e;}
  const buffer=await file.arrayBuffer();let pag=await PAG.PAGFile.load(buffer),view,c;
  const duration=pag.duration()/1e6,fps=pag.frameRate(),frames=Math.round(duration*fps),resources=[],retained=new Map(),defaults=new Map();
  let lastFrame=-1,last=0,applied=new Map();
  const meta={format:'PAG',width:pag.width(),height:pag.height(),duration,fps,frames,frameSource:'时长 × 文件帧率',runtime:'libpag 4.1.8 · WASM / WebGL',version:`Tag ${pag.tagLevel()}`};
  function dispose(){try{view?.destroy();}finally{view=null;retained.forEach(x=>x.destroy());retained.clear();pag?.destroy();pag=null;}}
  function describe(index,type,layerType){
    let layers=[];
    try{layers=vectorArray(pag.getLayersByEditableIndex(index,layerType));}catch{}
    const names=[],ranges=[];let width,height;
    for(const layer of layers){try{names.push(layer.layerName());const b=layer.getBounds(),w=b.width??b.right-b.left,h=b.height??b.bottom-b.top;if(w>0&&h>0){width=Math.round(w);height=Math.round(h);}ranges.push(`${(layer.startTime()/1e6).toFixed(2)}–${((layer.startTime()+layer.duration())/1e6).toFixed(2)}s`);}catch{}finally{layer.destroy?.();}}
    const id=`${type}:${index}`,r={id,type,label:names.join(' / ')||`${type==='text'?'文字':'图片'} #${index}`,width,height,range:ranges.length?ranges.join('，')+'（图层局部）':'未知',policy:'同 editableIndex 的图层一起修改'};
    if(type==='text'){const doc=pag.getTextData(index);if(!doc)return;r.value=doc.text??'';r.fontSize=doc.fontSize;r.fontFamily=doc.fontFamily;r.color=colorHex(doc.fillColor);r.bold=doc.fauxBold;r.width=doc.boxText?doc.boxTextSize?.x:width;r.height=doc.boxText?doc.boxTextSize?.y:height;defaults.set(id,{fontSize:doc.fontSize,fontFamily:doc.fontFamily,fontStyle:doc.fontStyle,fillColor:doc.fillColor,fauxBold:doc.fauxBold});}
    resources.push(r);
  }
  async function initView(){
    c=canvasIn(host,meta.width,meta.height);view=await PAG.PAGView.init(pag,c,{useScale:false,useCanvas2D:true});assert(view,'浏览器无法创建 PAG WebGL 视图。');lastFrame=-1;
  }
  try{
    validateMeta(meta);await initView();
    for(const [type,layerType,count] of [['text',3,pag.numTexts()],['image',5,pag.numImages()]]){
      let indices=vectorArray(pag.getEditableIndices(layerType));if(!indices.length&&count===0)continue;
      // getEditableIndices is authoritative, not the numeric count.
      for(const i of indices)if(Number.isInteger(i)&&i>=0&&i<count)describe(i,type,layerType);
    }
    await view.flush();
  }catch(e){dispose();throw e;}
  async function applyItem(item){
    const index=Number(item.id.split(':')[1]);assert(resources.some(r=>r.id===item.id&&r.type===item.type),'无效的 PAG editableIndex。');
    if(item.type==='text'){
      const doc=pag.getTextData(index),base=defaults.get(item.id);Object.assign(doc,base);doc.text=item.value;
      if(item.options.fontSize||item.options.overflow!=='native')doc.fontSize=item.fontSize;
      if(item.options.color){const [red,green,blue]=rgb(item.color);doc.fillColor={red,green,blue};}
      if(item.options.family!=='native')doc.fontFamily=item.fontFamily;if(item.options.bold)doc.fauxBold=true;
      pag.replaceText(index,doc);
    }else{
      const img=await imageFrom(item.value);pixelBudget(img.naturalWidth,img.naturalHeight);
      const next=PAG.PAGImage.fromSource(img),old=retained.get(index);
      try{pag.replaceImage(index,next);}catch(e){next.destroy();throw e;}
      retained.set(index,next);old?.destroy();
    }
  }
  async function redraw(){view.setProgress(Math.min(1,last/duration));await view.flush();lastFrame=Math.floor(last*fps+1e-6);}
  async function recreate(items){dispose();pag=await PAG.PAGFile.load(buffer);await initView();for(const item of items)await applyItem(item);await redraw();}
  async function replaceBatch(items){
    const next=new Map(items.map(x=>[slotKey(x.id,x.type),x])),previous=applied;
    try{
      if([...previous.keys()].some(k=>!next.has(k)))await recreate(items);
      else{for(const [key,item] of next)if(!same(previous.get(key),item))await applyItem(item);await redraw();}
      applied=next;
    }catch(e){try{await recreate([...previous.values()]);}catch{e.fatal=true;}throw e;}
  }
  return {meta,resources,warnings:['按官方 editableIndex 枚举真实可编辑层。文字显示依赖本机字体；替换不会改写 PAG。'],
    seek:async t=>{last=t;const frame=Math.min(frames-1,Math.floor(t*fps+1e-6));if(frame===lastFrame)return;view.setProgress(Math.min(1,frame/fps/duration));await view.flush();lastFrame=frame;},
    replaceBatch,snapshot:()=>({canvas:c}),destroy:dispose};
}

export async function svgaAdapter(file,files,host,urls){
  const mod=await import('svgaplayerweb'),SVGA=mod.default||mod;
  const wrapper=document.createElement('div');wrapper.style.cssText='width:100%;height:100%';host.replaceChildren(wrapper);
  const parser=new SVGA.Parser(),player=new SVGA.Player(wrapper);
  const {default:JSZip}=await import('jszip');window.JSZip=JSZip;window.JSZipUtils={getBinaryContent:async(url,callback)=>{try{const response=await fetch(url);callback(null,await response.arrayBuffer());}catch(e){callback(e);}}};
  let data;
  try{data=await new Promise((resolve,reject)=>parser.load(resourceURL(file,urls),resolve,reject));}catch(e){player.clear();throw new Error(`SVGA 解析失败：${e?.message||String(e)||'文件损坏或格式不兼容'}`);}
  const size=data.videoSize||{},fps=data.FPS||20,frames=data.frames;
  try{validateMeta({width:size.width,height:size.height,fps,frames,duration:frames/fps});}catch(e){player.clear();wrapper.remove();throw e;}
  const resources=Object.keys(data.images||{}).filter(id=>!String(data.images[id]).startsWith('SUQz')).map(id=>{
    const matching=(data.sprites||[]).filter(s=>s.imageKey===id||s.imageKey?.replace('.matte','')===id);
    let width,height,start=Infinity,end=-1;
    for(const s of matching)for(let i=0;i<(s.frames?.length||0);i++){const f=s.frames[i];if(f.alpha>.05&&f.layout?.width>0&&f.layout?.height>0){width??=Math.round(f.layout.width);height??=Math.round(f.layout.height);start=Math.min(start,i);end=Math.max(end,i);}}
    return {id,type:'imageText',label:id,width,height,range:end>=0?`${start}–${end}F`:'未知',policy:'位图 key；文字为独立叠加，不代表设计师指定槽位',fontSize:24,color:'#ffffff'};
  });
  player.clearsAfterStop=false;player.setVideoItem(data);player.setContentMode('AspectFit');player.stepToFrame(0,false);
  let lastFrame=0,applied=[];
  async function waitPrepared(){for(let i=0;i<100;i++){if(player._renderer?._prepared!==false)return;await new Promise(r=>setTimeout(r,20));}throw new Error('SVGA 位图准备超时。');}
  async function apply(items){
    player.clearDynamicObjects();player.setVideoItem(data);await waitPrepared();
    for(const item of items.filter(x=>x.type==='image')){await imageFrom(item.value);player.setImage(item.value,item.id);}
    for(const item of items.filter(x=>x.type==='text'))player.setText({text:item.value,size:`${item.bold?'bold ':''}${item.fontSize||24}px`,family:item.fontFamily||'Arial',color:item.color||'#ffffff'},item.id);
    player.stepToFrame(lastFrame,false);
    // The engine loads a new bitmap per dynamic key on draw. Wait for any visible cache image.
    for(const item of items.filter(x=>x.type==='image')){const img=player._renderer?._bitmapCache?.[item.id];if(img?.decode)await img.decode();}
    player.stepToFrame(lastFrame,false);
  }
  async function replaceBatch(items){try{await apply(items);applied=items;}catch(e){try{await apply(applied);}catch{e.fatal=true;}throw e;}}
  return {meta:{format:'SVGA',width:size.width,height:size.height,fps,frames,duration:frames/fps,frameSource:'文件声明',runtime:'svgaplayerweb 2.3.2 · Canvas',layers:data.sprites?.length},resources,warnings:['图片与文字可独立替换同一 key。文本是 Canvas 叠加，不等同 Android StaticLayout；音频暂不播放。'],
    seek:async t=>{const frame=Math.min(frames-1,Math.floor(t*fps+1e-6));if(frame!==lastFrame){player.stepToFrame(frame,false);lastFrame=frame;}},
    replaceBatch,snapshot:()=>({canvas:wrapper.querySelector('canvas')}),destroy:()=>{player.stopAnimation();player.clear();wrapper.remove();}};
}
