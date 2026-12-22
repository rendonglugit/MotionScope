import {assert,canvasIn,findLocal,imageFrom,resourceURL,validateLottie,validateMeta,pixelBudget} from '../core.js';

export async function lottieAdapter(file,files,host,urls) {
  const {default:lottie}=await import('lottie-web/build/player/lottie_light');
  const data=JSON.parse(await file.text());validateLottie(data);
  for(const asset of data.assets||[]) {
    if(!asset.p) continue;
    assert(typeof asset.p==='string'&&(asset.u===undefined||typeof asset.u==='string'),'Lottie 图片路径无效。');
    if(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(asset.p)) continue;
    const local=findLocal(files,(asset.u||'')+asset.p,file.localPath||file.name);
    assert(local,`缺少图片 ${asset.u||''}${asset.p}。请同时导入图片或 ZIP。外部链接不会自动请求。`);
    asset.p=resourceURL(local,urls);asset.u='';asset.e=1;
  }
  const warnings=[];
  for(const font of data.fonts?.list||[]) {if(font.fPath) warnings.push(`字体 ${font.fFamily} 使用系统字体替代，请在本机安装原字体。`);font.fPath='';font.fOrigin='n';}
  if(data.chars?.length) warnings.push('包含导出字形；替换文字可能缺字。');
  warnings.push('使用无表达式 SVG 播放器；AE 表达式不会执行。');
  let anim,last=0,lastFrame=-1;
  async function build(){anim?.destroy();host.replaceChildren();anim=lottie.loadAnimation({container:host,renderer:'svg',autoplay:false,loop:false,animationData:structuredClone(data),rendererSettings:{progressiveLoad:false}});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Lottie 加载超时。')),10000);anim.addEventListener('DOMLoaded',()=>{clearTimeout(timer);resolve();});anim.addEventListener('data_failed',()=>{clearTimeout(timer);reject(new Error('Lottie 资源加载失败。'));});});anim.setSubframe(false);lastFrame=Math.floor(last*data.fr);anim.goToAndStop(lastFrame,true);}
  try{await build();}catch(e){anim?.destroy();throw e;}
  const textLayers=[];
  function walk(layers,path='root'){for(const [i,l] of (layers||[]).entries()){if(l.ty===5&&l.t?.d?.k) textLayers.push({layer:l,id:`${path}/${i}`,name:l.nm||`文字 ${i}`});} }
  walk(data.layers);for(const a of data.assets||[]) if(a.layers)walk(a.layers,a.id);
  const resources=[...textLayers.map(({layer,id,name})=>({id,type:'text',label:name,value:layer.t.d.k[0]?.s?.t||''})),...(data.assets||[]).filter(a=>a.p).map(a=>({id:a.id,type:'image',label:a.id}))];
  return {meta:{format:'Lottie',width:data.w,height:data.h,fps:data.fr,frames:Math.ceil(data.op-data.ip),duration:(data.op-data.ip)/data.fr,frameSource:'文件声明',runtime:'lottie-web 5.13.0 · SVG light',layers:data.layers.length},resources,warnings,markers:data.markers||[],seek:async t=>{last=t;const frame=Math.min(Math.ceil(data.op-data.ip)-1,Math.floor(t*data.fr+1e-6));if(frame!==lastFrame){anim.goToAndStop(frame,true);lastFrame=frame;}},replace:async(id,value)=>{const text=textLayers.find(t=>t.id===id);let undo;if(text){const old=text.layer.t.d.k.map(k=>k.s.t);undo=()=>text.layer.t.d.k.forEach((k,i)=>k.s.t=old[i]);for(const k of text.layer.t.d.k)k.s.t=value;}else{const a=data.assets.find(a=>a.id===id);assert(a,'未识别的图片资源。');const old={p:a.p,u:a.u,e:a.e};undo=()=>Object.assign(a,old);a.p=value;a.u='';a.e=1;}try{await build();}catch(e){undo();try{await build();}catch{e.fatal=true;}throw e;}},snapshot:()=>({svg:host.querySelector('svg')}),destroy:()=>anim.destroy()};
}

let pagPromise;
export async function pagAdapter(file,files,host,urls) {
  const [{PAGInit},{default:wasmURL}]=await Promise.all([import('libpag'),import('libpag/lib/libpag.wasm?url')]);
  let PAG;try{PAG=await (pagPromise??=PAGInit({locateFile:()=>wasmURL}));}catch(e){pagPromise=null;throw e;}
  const pag=await PAG.PAGFile.load(await file.arrayBuffer());
  let view,c;
  const duration=pag.duration()/1e6,fps=pag.frameRate(),resources=[],retained=new Map();
  const frames=Math.round(duration*fps);
  try{
    validateMeta({width:pag.width(),height:pag.height(),duration,fps,frames});
    c=canvasIn(host,pag.width(),pag.height());view=await PAG.PAGView.init(pag,c,{useScale:false,useCanvas2D:true});
    assert(view,'浏览器无法创建 PAG WebGL 视图。');
    for(let i=0;i<pag.numTexts();i++) resources.push({id:`text:${i}`,type:'text',label:`文字图层 ${i}`,value:pag.getTextData(i).text});
    for(let i=0;i<pag.numImages();i++) resources.push({id:`image:${i}`,type:'image',label:`占位图片 ${i}`});
    await view.flush();
  }catch(e){view?.destroy();pag.destroy();throw e;}
  let lastFrame=-1;
  return {
    meta:{format:'PAG',width:c.width,height:c.height,duration,fps,frames,frameSource:'时长 × 文件帧率',runtime:'libpag 4.1.8 · WASM / WebGL',version:`Tag ${pag.tagLevel()}`},
    resources,warnings:['文字显示依赖本机字体。替换仅影响当前预览，不会改写 PAG。'],
    seek:async t=>{const frame=Math.min(frames-1,Math.floor(t*fps+1e-6));if(frame===lastFrame)return;view.setProgress(Math.min(1,frame/fps/duration));await view.flush();lastFrame=frame;},
    replace:async(id,value)=>{
      const [kind,n]=id.split(':');
      if(kind==='text'){const doc=pag.getTextData(+n);doc.text=value;pag.replaceText(+n,doc);}
      else{
        const img=await imageFrom(value);pixelBudget(img.naturalWidth,img.naturalHeight);
        const next=PAG.PAGImage.fromSource(img),previous=retained.get(+n);
        try{pag.replaceImage(+n,next);}catch(e){next.destroy();throw e;}
        retained.set(+n,next);previous?.destroy();
      }
      try{await view.flush();}catch(e){e.fatal=true;throw e;}
    },
    snapshot:()=>({canvas:c}),destroy:()=>{view.destroy();retained.forEach(x=>x.destroy());retained.clear();pag.destroy();}
  };
}

export async function svgaAdapter(file,files,host,urls) {
  const mod=await import('svgaplayerweb');const SVGA=mod.default||mod;
  const wrapper=document.createElement('div');wrapper.style.cssText='width:100%;height:100%';host.replaceChildren(wrapper);
  const parser=new SVGA.Parser(),player=new SVGA.Player(wrapper);
  let data;
  const {default:JSZip}=await import('jszip');
  window.JSZip=JSZip;window.JSZipUtils={getBinaryContent:async(url,callback)=>{try{const response=await fetch(url);callback(null,await response.arrayBuffer());}catch(e){callback(e);}}};
  try{data=await new Promise((resolve,reject)=>parser.load(resourceURL(file,urls),resolve,reject));}catch(e){player.clear();throw new Error(`SVGA 解析失败：${e?.message||String(e)||'文件损坏或格式不兼容'}`);}
  const size=data.videoSize||{},fps=data.FPS||20,frames=data.frames;
  try{validateMeta({width:size.width,height:size.height,fps,frames,duration:frames/fps});}catch(e){player.clear();wrapper.remove();throw e;}
  player.clearsAfterStop=false;player.setVideoItem(data);player.setContentMode('AspectFit');player.stepToFrame(0,false);
  let lastFrame=-1;
  return {meta:{format:'SVGA',width:size.width,height:size.height,fps,frames,duration:frames/fps,frameSource:'文件声明',runtime:'svgaplayerweb 2.3.2 · Canvas',layers:data.sprites?.length},resources:Object.keys(data.images||{}).map(id=>({id,type:'imageText',label:id,value:''})),warnings:['每个图片 key 可替换图片，或叠加文字。音频预览暂不播放。'],seek:async t=>{const frame=Math.min(frames-1,Math.floor(t*fps+1e-6));if(frame!==lastFrame){player.stepToFrame(frame,false);lastFrame=frame;}},replace:async(id,value,type)=>{if(type==='text')player.setText({text:value,size:'24px',color:'#ffffff'},id);else {player.setImage(value,id);player.stepToFrame(player._currentFrame||0,false);const img=player._renderer?._bitmapCache?.[id];if(img?.decode)await img.decode();}player.stepToFrame(player._currentFrame||0,false);},snapshot:()=>({canvas:wrapper.querySelector('canvas')}),destroy:()=>{player.stopAnimation();player.clear();wrapper.remove();}};
}
