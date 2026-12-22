import './style.css';
import {createLatestTask} from './adapters/video-frame-driver.js';
import {createIcons,Activity,Upload,Plus,Search,Play,Pause,SkipBack,SkipForward,Repeat,RotateCcw,Maximize,Scan,Download,ShieldCheck,Info,ChevronLeft,ChevronRight,FileJson,Image,Code,FolderOpen,X,Copy,BookOpen,Check,Layers,MousePointer2,Camera,ArrowUpRight} from 'lucide';
import {basename,bytes,classify,download,escapeHTML as esc,expandFiles,ext,frameAt,frameTime,resourceURL,stem,normalizeSettings,validateMeta,pathOf,manifestPath,reconcileTimeline,assert,imageFrom,pixelBudget} from './core.js';
import {demoData} from './demo.js';
const icons={Activity,Upload,Plus,Search,Play,Pause,SkipBack,SkipForward,Repeat,RotateCcw,Maximize,Scan,Download,ShieldCheck,Info,ChevronLeft,ChevronRight,FileJson,Image,Code,FolderOpen,X,Copy,BookOpen,Check,Layers,MousePointer2,Camera,ArrowUpRight};
const icon=(name)=>`<i data-lucide="${name}"></i>`;
const refreshIcons=()=>createIcons({icons,attrs:{'aria-hidden':'true'}});
const $=s=>document.querySelector(s);
const formats=['Lottie','PAG','SVGA','VAP','YYEVA','Spine','Spritesheet','APNG','WebP','GIF'];
const docs={Lottie:'https://github.com/airbnb/lottie-web',PAG:'https://pag.io/docs/apis-web.html',SVGA:'https://github.com/svga/SVGAPlayer-Web',VAP:'https://github.com/Tencent/vap/tree/master/web',YYEVA:'https://github.com/yylive/YYEVA-Web',Spine:'https://esotericsoftware.com/spine-player',Spritesheet:'https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/drawImage',APNG:'https://www.w3.org/TR/png-3/',WebP:'https://developers.google.com/speed/webp/docs/riff_container',GIF:'https://www.w3.org/Graphics/GIF/spec-gif89a.txt'};
const samples=[
 {format:'Lottie',name:'星光礼盒.json',label:'星光礼盒',files:['starlight.json'],source:'MotionScope 原创 · MIT'},
 {format:'PAG',name:'PAG_LOGO.pag',label:'PAG 标志',files:['logo.pag'],source:'Tencent / libpag 官方示例 · Apache-2.0',url:'https://github.com/Tencent/libpag'},
 {format:'SVGA',name:'rose.svga',label:'玫瑰礼物',files:['rose.svga'],source:'svga / SVGAPlayer-Web 官方示例 · Apache-2.0',url:'https://github.com/svga/SVGAPlayer-Web/tree/master/tests/samples'},
 {format:'VAP',name:'vap-gift.mp4',label:'融合礼物',files:['vap-gift.mp4','vap-gift.json'],source:'Tencent / vap 官方 Web 示例 · MIT',url:'https://github.com/Tencent/vap/tree/master/web/demo'},
 {format:'YYEVA',name:'yyeva-gift.mp4',label:'动态融合示例',files:['yyeva-gift.mp4'],source:'yylive / YYEVA-Web 官方示例 · Apache-2.0',url:'https://github.com/yylive/YYEVA-Web'},
 {format:'Spine',name:'scope-mascot.json',label:'星星吉祥物',files:['scope-mascot.json','scope-mascot.atlas','scope-mascot.png'],source:'MotionScope 原创 · MIT（运行时独立许可）'},
 {format:'Spritesheet',name:'sparkle-sprite.png',label:'闪光连击',files:['sparkle-sprite.png'],source:'MotionScope 原创 · MIT',grid:{columns:6,rows:4,count:24,fps:24}},
 {format:'APNG',name:'sparkle.apng',label:'流光星环',files:['sparkle.apng'],source:'MotionScope 原创 · MIT'},
 {format:'WebP',name:'sparkle.webp',label:'流光星环',files:['sparkle.webp'],source:'MotionScope 原创 · MIT'},
 {format:'GIF',name:'sparkle.gif',label:'流光星环',files:['sparkle.gif'],source:'MotionScope 原创 · MIT'},
].map((s,i)=>({...s,id:`demo-${i}`,demo:true}));
let entries=[...samples],active=null,adapter=null,urls=[],tab='overview',loading=false,loadId=0;
let state={time:0,playing:false,speed:1,loop:true,background:'checker',color:'#eae6f3',zoom:'fit',border:false,rangeStart:0,rangeEnd:null};
const seekTasks=createLatestTask();
let seekVersion=0;
let busy=false,importing=false,attachTarget=null,playVersion=0,lastTick=performance.now(),lastUI=0,replaceValues=Object.create(null);
document.querySelector('#app').innerHTML=`
<header><div class="brand"><div class="brand-mark">${icon('activity')}</div><span>Motion<span>Scope</span></span><small>BETA</small></div><nav aria-label="主导航"><button class="active" id="nav-workbench">预览工作台</button><button id="nav-capabilities">格式支持</button><button id="nav-guide">使用指南</button></nav><div class="header-actions"><div class="privacy">${icon('shield-check')}文件仅在本地处理</div><button id="export-top" class="quiet">${icon('download')}<span>导出检查报告</span></button></div></header>
<section class="workspace-title"><div><h1>让每一帧，都清晰可见<span style="color:var(--accent)">。</span></h1><p>一个工作台，检查多种动效。为设计交付与开发验收而生。</p></div><button class="primary" id="upload-main">${icon('upload')}导入素材 <kbd style="background:#ffffff20;border-color:#ffffff30;color:white">⌘ O</kbd></button></section>
<main class="shell"><aside class="panel sidebar"><div class="panel-heading"><span>素材库 <span id="file-count" class="count">10</span></span><button class="icon quiet" id="add-files" aria-label="添加素材">${icon('plus')}</button></div><div class="library-filter"><input class="search" id="search" type="search" placeholder="搜索文件或格式…" aria-label="搜索素材"/></div><div class="section-label">FILES & EXAMPLES</div><div id="file-list" class="file-list"></div><div class="sidebar-bottom"><button id="upload-folder">${icon('folder-open')}导入文件夹 / 素材包</button><p>支持拖拽 · ZIP 自动解包</p></div></aside>
<section class="center"><div class="panel preview" id="preview"><div class="preview-top"><div class="current-file">${icon('file-json')}<strong id="current-name">星光礼盒.json</strong><span class="badge" id="current-format">LOTTIE</span></div><div class="toolbar"><button class="icon quiet" id="reset" title="重新加载，恢复素材" aria-label="恢复素材">${icon('rotate-ccw')}</button><button class="icon quiet" id="screenshot" title="导出当前帧 PNG" aria-label="导出当前帧">${icon('camera')}</button><button class="icon quiet" id="fullscreen" title="全屏预览" aria-label="全屏预览">${icon('maximize')}</button></div></div><div class="stage" id="stage" data-bg="checker"><div class="stage-head"><span id="stage-mode">透明背景</span><span id="stage-size" class="mono">512 × 512</span></div><div class="stage-center" id="stage-center"><div class="artboard" id="artboard"></div></div><div class="stage-foot"><span id="stage-caption">拖入文件，开始检查</span><span>本地预览 · 不上传素材</span></div><div class="loading" id="loading"><div class="spinner"></div><span id="loading-text">正在准备播放器…</span></div></div><div class="playback"><div class="timeline-labels"><span>时间线 <strong id="frame-label" class="mono">FRAME 000 / 120</strong></span><span id="fps-label" class="mono">30 FPS</span></div><input id="timeline" class="timeline" type="range" min="0" max="1000" value="0" step="1" aria-label="动画时间线"/><div class="transport"><div class="transport-group"><button id="first" title="第一帧" aria-label="第一帧">${icon('skip-back')}</button><button id="previous" title="上一帧 ←" aria-label="上一帧">${icon('chevron-left')}</button><button id="play" class="play" title="播放 / 暂停 空格" aria-label="播放">${icon('play')}</button><button id="next" title="下一帧 →" aria-label="下一帧">${icon('chevron-right')}</button><button id="last" title="最后一帧" aria-label="最后一帧">${icon('skip-forward')}</button><span id="time-display" class="time mono">00:00.00 / 00:04.00</span></div><div class="transport-group"><select id="speed" aria-label="播放速度"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1.0×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select><button id="loop" class="on" title="循环播放" aria-label="循环播放" aria-pressed="true">${icon('repeat')}</button></div></div></div><div class="stage-settings"><span>背景</span><div class="swatches"><button class="swatch selected" data-bg="checker" title="透明棋盘" aria-label="透明棋盘背景"></button><button class="swatch" data-bg="white" title="白色" aria-label="白色背景"></button><button class="swatch" data-bg="dark" title="深色" aria-label="深色背景"></button><input id="bg-color" type="color" value="#eae6f3" aria-label="自定义背景色"/></div><button id="scene-bg" class="quiet" title="导入房间截图作为背景">${icon('image')}场景</button><div class="divider"></div><span>缩放</span><select class="zoom" id="zoom" aria-label="预览缩放"><option value="fit">适应画布</option><option value="0.5">50%</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select><button class="quiet" id="bounds" aria-pressed="false">${icon('scan')}边界</button><button class="quiet" id="range-toggle">A–B 区间</button></div><div id="range-settings" class="stage-settings" hidden style="display:none;border-top:1px solid var(--line)"><label>起点 <input id="range-a" type="number" min="0" value="0" step="0.01" class="frame-input"/> s</label><label>终点 <input id="range-b" type="number" min="0" value="4" step="0.01" class="frame-input"/> s</label><button id="apply-range">应用区间</button><button id="clear-range" class="quiet">清除</button></div></div><div class="note-bar"><span class="dot"></span><span id="status-note">本地解码，无需上传。选择左侧示例，探索不同格式。</span></div></section>
<aside class="panel right"><div class="tabs" role="tablist" aria-label="检查面板"><button data-tab="overview" class="active" role="tab" aria-selected="true">素材信息</button><button data-tab="resources" role="tab" aria-selected="false">动态资源</button><button data-tab="api" role="tab" aria-selected="false">API</button></div><div id="inspector" class="inspector"></div><div class="inspector-bottom"><button id="restore-config-direct" class="quiet">恢复配置</button><button id="export-config">${icon('file-json')}导出配置</button></div></aside></main>
<footer><div class="formats-line"><span>支持格式</span>${formats.map(f=>`<span>${f}</span>`).join('')}</div><span><kbd>Space</kbd> 播放 <kbd>←</kbd><kbd>→</kbd> 逐帧 · MotionScope v0.1</span></footer>
<input id="file-input" type="file" multiple hidden accept=".pag,.svga,.json,.lottie,.zip,.skel,.atlas,.mp4,.png,.apng,.webp,.gif,.jpg,.jpeg"/><input id="folder-input" type="file" webkitdirectory multiple hidden/><input id="scene-input" type="file" accept="image/*" hidden/><input id="config-input" type="file" accept=".json" hidden/>
<dialog id="dialog"><div class="dialog-head"><h2 id="dialog-title"></h2><button class="icon quiet" id="dialog-close" aria-label="关闭">${icon('x')}</button></div><div class="dialog-body" id="dialog-body"></div></dialog><div class="drop-overlay" id="drop-overlay">松开文件，开始预览</div><div id="toast" class="toast" role="status"></div>`;

function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('visible'),4500);}
function formatTime(t){const m=Math.floor(t/60),s=t%60;return `${String(m).padStart(2,'0')}:${s.toFixed(2).padStart(5,'0')}`;}
function renderLibrary(){const q=$('#search').value.toLowerCase();$('#file-count').textContent=entries.length;$('#file-list').innerHTML=entries.filter(e=>`${e.name} ${e.format} ${e.label||''}`.toLowerCase().includes(q)).map(e=>`<button class="file ${active?.id===e.id?'active':''}" data-id="${esc(e.id)}" title="${esc(e.name)}"><span class="format-icon" data-format="${esc(e.format)}">${e.format==='Spritesheet'?'SPR':esc(e.format.slice(0,4).toUpperCase())}</span><span class="file-info"><span class="file-name">${esc(e.label||e.name)}</span><span class="file-sub">${esc(e.format)}<span>·</span>${e.demo?'内置示例':bytes(e.file.size)}</span></span>${active?.id===e.id?'<span class="selected-dot"></span>':''}</button>`).join('');}
async function getBundle(entry){if(entry.bundle)return entry.bundle;if(entry.demo){if(entry.format==='Lottie'){entry.bundle=[new File([JSON.stringify(demoData())],entry.name,{type:'application/json'})];}else {entry.bundle=await Promise.all(entry.files.map(async path=>{const response=await fetch(`${import.meta.env.BASE_URL}samples/${path}`);if(!response.ok)throw new Error(`示例 ${path} 加载失败 (${response.status})`);return new File([await response.arrayBuffer()],path,{type:path.endsWith('.mp4')?'video/mp4':''});}));}return entry.bundle;}throw new Error("素材包不存在，请重新导入。");}
async function buildAdapter(file,files,host,localUrls,format){if(format==='Lottie')return (await import('./adapters/standard.js')).lottieAdapter(file,files,host,localUrls);if(format==='PAG')return (await import('./adapters/standard.js')).pagAdapter(file,files,host,localUrls);if(format==='SVGA')return (await import('./adapters/standard.js')).svgaAdapter(file,files,host,localUrls);if(format==='Spine')return (await import('./adapters/spine.js')).spineAdapter(file,files,host,localUrls);if(['Video','VAP','YYEVA'].includes(format))return (await import('./adapters/video.js')).videoAdapter(file,files,host,localUrls,format==='Video'?'auto':format);const R=await import('./adapters/raster.js');if(format==='GIF')return R.gifAdapter(file,files,host,localUrls);if(format==='APNG'||format==='PNG')return R.pngAdapter(file,files,host,localUrls);if(format==='WebP')return R.webpAdapter(file,files,host,localUrls);return R.spriteAdapter(file,files,host,localUrls);}
function disposeAdapter(target){try{target?.destroy?.();}catch(e){console.warn('播放器销毁异常',e);}}
async function load(entry){
  if(loading)return toast('正在加载素材，请稍候。');
  const token=++loadId;seekVersion++;loading=true;setPlaying(false);$('#loading').classList.add('visible');$('#loading-text').textContent=`正在加载 ${entry.format} 播放器…`;
  while(busy)await new Promise(resolve=>setTimeout(resolve,10));
  disposeAdapter(adapter);adapter=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];active=entry;replaceValues=Object.create(null);state.time=0;state.rangeStart=0;state.rangeEnd=null;$('#current-name').textContent=entry.name;$('#current-format').textContent=entry.format.toUpperCase();renderLibrary();updateTransport();renderInspector();
  $('#artboard').replaceChildren();$('#artboard').style.cssText='';$('#artboard').classList.toggle('bordered',state.border);
  try {
    const bundle=await getBundle(entry);entry.file=entry.file||bundle[0];
    adapter=await buildAdapter(entry.file,bundle,$('#artboard'),urls,entry.protocol||(ext(entry.file.name)==='mp4'&&!entry.demo?'Video':entry.format));
    if(token!==loadId)return;
    entry.format=adapter.meta.format;$('#current-format').textContent=entry.format.toUpperCase();renderLibrary();
    if(entry.grid&&adapter.configure)adapter.configure(entry.grid);
    validateMeta(adapter.meta);
    $('#stage-size').textContent=`${adapter.meta.width||'?'} × ${adapter.meta.height||'?'}`;
    $('#stage-caption').textContent=entry.demo?'内置示例 · '+(entry.label||entry.format):'本地素材 · '+bytes(entry.file.size);
    $('#status-note').textContent=adapter.native?'视频时间定位为近似值；App 效果仍需真机验证。':adapter.meta.frameSource+' · 文件保留在当前浏览器内';
    syncRange();$('#speed').value=state.speed;
    adapter.setSpeed?.(state.speed);await adapter.seek(0);renderInspector();fit();updateTransport();setPlaying(true);
  }catch(error){disposeAdapter(adapter);adapter=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('#artboard').style.cssText='width:100%;height:auto;max-width:420px';$('#artboard').innerHTML=`<div class="error"><strong>这份素材暂时无法预览</strong>${esc(error.message||String(error))}<p style="font-size:11px">配套文件可一起拖入，或打包为 ZIP 后重新导入。</p></div>`;$('#stage-size').textContent='—';$('#status-note').textContent='加载未完成 · 请检查文件、配置及运行时版本';renderInspector();toast(error.message||'加载失败');}
  finally{loading=false;$('#loading').classList.remove('visible');updateTransport();}
}
async function importFiles(list){
  if(!list?.length)return;
  if(loading||importing)return toast('请等待当前素材加载完成。');
  importing=true;const supplement=attachTarget;attachTarget=null;
  try{
    const files=await expandFiles(Array.from(list)),groups=new Map(),added=[],records=[];
    for(const f of files){
      let format=classify(f.name);
      if(ext(f.name)==='json'){
        try{const json=JSON.parse(await f.text());if(json?.kind==='motionscope-config'){records.push(json);continue;}format=classify(f.name,json);}
        catch{format='JSON';}
      }
      if(!groups.has(f.importScope))groups.set(f.importScope,[]);
      groups.get(f.importScope).push({file:f,format});
    }
    if(supplement){
      assert(active===supplement&&!supplement.demo,'当前素材已切换，请重新选择依赖。');
      const extras=[...groups.values()].flat().map(x=>x.file);
      assert(extras.length,'未选择依赖文件。');
      const merged=[...supplement.bundle,...extras],paths=merged.map(pathOf);
      assert(new Set(paths).size===paths.length,'依赖存在同路径文件，请重新导入完整素材包。');
      assert(merged.length<=500&&merged.reduce((n,f)=>n+f.size,0)<=250*1024*1024,'素材包超过容量限制。');
      supplement.bundle=merged;await load(supplement);return;
    }
    for(const group of groups.values()){
      const bundle=group.map(x=>x.file),paths=bundle.map(pathOf);
      assert(new Set(paths).size===paths.length,'导入包包含同路径资源，请分别导入。');
      for(const {file,format} of group){
        if(['JSON','VAP config','YYEVA config','Atlas','Unknown'].includes(format))continue;
        const entry={id:crypto.randomUUID(),name:file.name,format,file,bundle};entries.unshift(entry);added.push(entry);
      }
    }
    renderLibrary();
    if(added.length)await load(added.find(e=>!['PNG','Image'].includes(e.format))||added[0]);
    else if(records.length===1)await restoreConfig(records[0]);
    else if(records.length>1)toast('请一次恢复一个检查配置。');
    else toast('请将依赖与动画一起导入，或使用当前素材的「补充依赖」。');
  }catch(e){toast(e.message);}
  finally{importing=false;$('#file-input').value='';$('#folder-input').value='';}
}
function syncRange(){
  const duration=adapter?.meta.duration||0;
  $('#range-a').value=String(state.rangeStart);$('#range-b').value=String(state.rangeEnd??duration);
  $('#range-a').max=String(duration);$('#range-b').max=String(duration);
}
function resetTimelineForAdapter(){
  if(!adapter)return;
  Object.assign(state,reconcileTimeline(state,adapter.meta.duration,{reset:true}));
  // A format-specific duration change resets the interval, not just its label.
  state.rangeStart=0;state.rangeEnd=null;syncRange();updateTransport();
}

function fit(){if(!adapter)return;const box=$('#stage-center'),display=adapter.displaySize?.(),w=display?.width||adapter.meta.width||512,h=display?.height||adapter.meta.height||512;const scale=state.zoom==='fit'?Math.max(.01,Math.min((box.clientWidth-24)/w,(box.clientHeight-10)/h,1.5)):+state.zoom;const art=$('#artboard');art.style.width=`${w}px`;art.style.height=`${h}px`;art.style.maxWidth='';art.style.transform=`scale(${scale})`;}
function currentFrame(){if(!adapter)return 0;if(adapter.delays)return frameAt(adapter.delays,state.time*1000);return Math.min((adapter.meta.frames||1)-1,Math.floor(state.time*(adapter.meta.fps||30)+1e-6));}
function updateTransport(){const m=adapter?.meta;$('#frame-label').textContent=m?`FRAME ${String(currentFrame()).padStart(3,'0')} / ${esc(m.frames||'—')}`:'FRAME —';$('#fps-label').textContent=m?.fps?`${Number(m.fps.toFixed(2))} FPS${adapter.delays?' AVG':m.format==='Spine'?' 采样':''}`:'—';$('#time-display').textContent=`${formatTime(state.time)} / ${formatTime(m?.duration||0)}`;$('#timeline').value=m?Math.round(state.time/m.duration*1000):0;for(const id of ['play','first','last','previous','next','timeline','screenshot'])$('#'+id).disabled=!adapter;}
function renderPlay(){ $('#play').innerHTML=icon(state.playing?'pause':'play');$('#play').setAttribute('aria-label',state.playing?'暂停':'播放');refreshIcons(); }
async function setPlaying(value){
  const request=++playVersion,target=adapter;state.playing=!!value&&!!target;renderPlay();lastTick=performance.now();
  if(target?.native){try{if(state.playing)await target.play();else target.pause();}catch(e){if(request===playVersion&&adapter===target){state.playing=false;renderPlay();toast(`播放被浏览器阻止，请再点击播放。${e.message||''}`);}}}
}

async function seek(t,pause=true){
  if(!adapter)return;
  const target=adapter,version=++seekVersion;
  if(pause)await setPlaying(false);
  if(adapter!==target||version!==seekVersion||loading)return;
  state.time=Math.max(0,Math.min(Number.isFinite(t)?t:0,Math.max(0,target.meta.duration-0.00001)));updateTransport();
  try{await seekTasks.run(async()=>{
    while(busy)await new Promise(resolve=>setTimeout(resolve,10));
    if(adapter!==target||loading||version!==seekVersion)return;
    busy=true;try{await target.seek(state.time);}finally{busy=false;}
    if(adapter===target&&version===seekVersion)updateTransport();
  });}catch(e){if(adapter===target&&version===seekVersion)toast(e.message);}
}
async function step(delta){if(!adapter)return;const i=Math.max(0,Math.min(adapter.meta.frames-1,currentFrame()+delta));await seek(adapter.frameTime?adapter.frameTime(i):i/(adapter.meta.fps||30));}
async function tick(now){
  const dt=Math.max(0,Math.min(.1,(now-lastTick)/1000));lastTick=now;
  const target=adapter,version=seekVersion;
  try{
    if(!state.playing||!target||loading||busy)return;
    if(target.getDiagnostics?.().error)throw new Error(target.getDiagnostics().error);
    const end=state.rangeEnd??target.meta.duration,start=state.rangeStart;
    let t=target.native?target.getTime():state.time+dt*state.speed;
    // Native full loops are owned by the video element. Do not seek again at its wrap.
    const nativeFullLoop=target.native&&state.loop&&start===0&&state.rangeEnd===null;
    if(!nativeFullLoop&&(t>=end-.001||(target.native&&t<state.time-.1))){
      if(state.loop){t=start;if(target.native)await target.seek(t);}
      else{const finalTime=target.frameTime?target.frameTime(frameAt(target.delays,Math.max(0,end*1000-.001))):Math.floor(Math.max(0,end-0.00001)*(target.meta.fps||30))/(target.meta.fps||30);t=Math.max(start,finalTime);await setPlaying(false);if(target.native)await target.seek(t);}
    }
    if(adapter!==target||version!==seekVersion||loading)return;
    state.time=Math.max(0,Math.min(t,Math.max(0,target.meta.duration-0.00001)));
    if(!target.native&&!busy){busy=true;try{await target.seek(state.time);}finally{busy=false;}}
    if(now-lastUI>50){updateTransport();lastUI=now;}
  }catch(e){if(adapter===target&&version===seekVersion){await setPlaying(false);toast(e.message);}}
  finally{requestAnimationFrame(tick);}
}
function dependencyControls(){
  if(!active)return '';
  const video=ext(active.name)==='mp4'||active.file&&ext(active.file.name)==='mp4';
  return `<div class="config-section"><h2>素材关联</h2>${video?`<label>透明视频协议<select id="video-protocol" class="form-input"><option value="Video" ${!active.protocol||active.protocol==='Video'?'selected':''}>自动识别</option><option value="VAP" ${active.protocol==='VAP'?'selected':''}>VAP</option><option value="YYEVA" ${active.protocol==='YYEVA'?'selected':''}>YYEVA</option></select></label>`:''}${active.demo?'':'<button id="supplement-files" class="quiet">补充依赖</button>'}</div>`;
}
function bindRecovery(){
  $('#video-protocol')?.addEventListener('change',e=>{active.protocol=e.target.value;load(active);});
  $('#supplement-files')?.addEventListener('click',()=>{attachTarget=active;$('#file-input').click();});
}
function renderInspector(){
  const root=$('#inspector'),m=adapter?.meta;
  if(!m){root.innerHTML='<h2>检查面板</h2><p class="empty-small">导入素材或选择左侧默认示例，查看文件信息、动态资源和 API。</p>';if(active){root.insertAdjacentHTML('beforeend',dependencyControls());bindRecovery();}return;}
  if(tab==='overview'){
    root.innerHTML=`<h2>Animation overview</h2><span class="badge">${esc(m.format.toUpperCase())}</span> <span class="muted" style="font-size:10px">${adapter.native?'融合透明视频':m.format==='Spine'?'骨骼动画':'本地动画预览'}</span><div class="data-grid"><div class="metric"><label>画布宽度</label><strong>${esc(m.width||'—')}<small>px</small></strong></div><div class="metric"><label>画布高度</label><strong>${esc(m.height||'—')}<small>px</small></strong></div><div class="metric"><label>动画时长</label><strong>${m.duration.toFixed(2)}<small>s</small></strong></div><div class="metric"><label>${m.format==='Spine'?'检查采样帧数':'总帧数'}</label><strong>${esc(m.frames||'—')}<small>frames</small></strong></div></div><div class="meta-list">${[['文件大小',bytes(active.file.size)],['帧率',m.fps?`${Number(m.fps.toFixed(2))} FPS`:'未知'],['帧信息来源',m.frameSource],['播放器',m.runtime],...(m.version?[['格式版本',m.version]]:[]),...(m.layers!==undefined?[['图层数量',m.layers]]:[]),...(m.videoSize?[['原视频尺寸',m.videoSize]]:[]),['动态资源',`${adapter.resources.length} 项`]].map(([k,v])=>`<div class="meta-row"><span>${esc(k)}</span><b class="mono">${esc(v)}</b></div>`).join('')}</div>${adapter.markers?.length?`<div class="config-section"><h2>Markers</h2>${adapter.markers.map((mark,i)=>`<button class="quiet marker" data-index="${i}" style="font-size:10px;margin:3px">${esc(mark.cm||mark.tm)}</button>`).join('')}</div>`:''}<div class="info-block"><strong>${icon('info')}检查提示</strong><ul>${(adapter.warnings||[]).map(w=>`<li>${esc(w)}</li>`).join('')||'<li>该文件按本地时间线预览。</li>'}</ul></div><div class="file-source">${active.demo?`示例来源：${active.url?`<a href="${active.url}" target="_blank" rel="noopener">${esc(active.source)}</a>`:esc(active.source)}`:'来源：本地导入 · 未上传'}<br/>${active.demo?'<button class="quiet" id="download-sample" style="font-size:10px;padding:5px 0">下载此示例及配套文件 ↗</button>':''}</div>`;
    root.querySelectorAll('.marker').forEach(b=>b.onclick=()=>seek(adapter.markers[+b.dataset.index].tm/m.fps));
    $('#download-sample')?.addEventListener('click',downloadSample);
  }else if(tab==='resources'){
    root.innerHTML=`<h2>Dynamic resources</h2><p class="empty-small" style="padding:0">修改仅影响当前预览。${adapter.resources.length?'点击顶部重置可恢复原始素材。':'当前文件没有可替换的文字或图片。'}</p>${adapter.resources.map((r,i)=>`<div class="resource" data-resource="${i}"><label>${r.type==='text'?'T':'▧'} &nbsp;${esc(r.label)}</label>${r.type==='text'||r.type==='imageText'?`<input type="text" value="${esc(replaceValues[r.id]?.value||r.value||'')}" placeholder="输入预览文字" aria-label="${esc(r.label)}文字"/><button class="apply-text">应用文字</button>`:''}${r.type!=='text'?`<label style="margin:9px 0 4px">替换图片 <input type="file" accept="image/png,image/jpeg,image/webp" class="replace-image" aria-label="替换 ${esc(r.label)}"/></label>`:''}</div>`).join('')}${adapter.grid?`<div class="config-section"><h2>Spritesheet 网格</h2><div class="grid-form">${[['columns','列数'],['rows','行数'],['count','有效帧数'],['fps','FPS']].map(([k,n])=>`<label>${n}<input id="grid-${k}" type="number" min="1" value="${adapter.grid[k]}"/></label>`).join('')}</div><button id="apply-grid" style="margin-top:10px;font-size:11px">应用网格</button><div class="grid-modes"><button data-mode="frame">动画</button><button data-mode="grid">网格</button><button data-mode="original">原图</button></div></div>`:''}${adapter.actions?`<div class="config-section"><h2>Spine 动作与皮肤</h2><label>动作<select id="spine-action" class="form-input">${adapter.actions.map(a=>`<option ${adapter.getSettings?.().action===a?'selected':''}>${esc(a)}</option>`).join('')}</select></label><label>皮肤<select id="spine-skin" class="form-input">${adapter.skins.map(a=>`<option ${adapter.getSettings?.().skin===a?'selected':''}>${esc(a)}</option>`).join('')}</select></label><label><input type="checkbox" id="spine-debug" ${adapter.getSettings?.().debug?'checked':''}/> 显示骨骼 / 网格调试</label></div>`:''}`;
    root.querySelectorAll('[data-resource]').forEach(el=>{const r=adapter.resources[+el.dataset.resource];el.querySelector('.apply-text')?.addEventListener('click',()=>replaceResource(r,el.querySelector('input[type=text]').value,'text'));el.querySelector('.replace-image')?.addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(file.size>10*1024*1024)return toast('替换图片最大 10 MB。');const target=adapter,entry=active;const reader=new FileReader();reader.onload=()=>{if(adapter===target&&active===entry&&!loading)replaceResource(r,reader.result,'image');};reader.readAsDataURL(file);});});
    $('#apply-grid')?.addEventListener('click',async()=>{const config=Object.fromEntries(['columns','rows','count','fps'].map(k=>[k,+$('#grid-'+k).value]));try{if(busy||loading)return;const target=adapter;await setPlaying(false);if(adapter!==target||loading)return;adapter.configure(config);active.grid=config;resetTimelineForAdapter();await seek(0);fit();$('#stage-size').textContent=`${m.width} × ${m.height}`;toast('网格已更新');}catch(e){toast(e.message);}});
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{adapter.setMode(b.dataset.mode);fit();});
    $('#spine-action')?.addEventListener('change',async e=>{if(busy||loading)return;await setPlaying(false);adapter.setAction(e.target.value);resetTimelineForAdapter();await seek(0);fit();});$('#spine-skin')?.addEventListener('change',e=>adapter.setSkin(e.target.value));$('#spine-debug')?.addEventListener('change',e=>adapter.setDebug(e.target.checked));
  }else {
    const r=adapter.resources[0],key=JSON.stringify(r?.id||'resourceKey');
    const code={Lottie:`// 在原始 JSON 上修改后重新载入\n// 替换图片 asset.p（使用本地 URL）\nanimation.goToAndStop(30, true);\nanimation.setSpeed(0.5);`,PAG:`const doc = pagFile.getTextData(0);\ndoc.text = '预览昵称';\npagFile.replaceText(0, doc);\npagView.setProgress(0.5);\nawait pagView.flush();`,SVGA:`player.stepToFrame(30, false);\nplayer.setImage(localImageURL, ${key});\nplayer.setText('预览昵称', ${key});`,VAP:`new Vap({\n  container, src: localVideoURL,\n  config: vapJSON, mute: true,\n  [${key}]: localValue\n});\nplayer.setTime(1.5); // 秒，近似定位`,YYEVA:`await yyEva({\n  container, videoUrl: localFile,\n  useMetaData: true,\n  useVideoDBCache: false,\n  effects: { [${key}]: { text: '昵称' } }\n});`,Spine:`// 导出版本必须匹配运行时 4.2\nstate.setAnimation(0, ${JSON.stringify(adapter.actions?.[0]||'idle')}, true);\nskeleton.setSkinByName(${JSON.stringify(adapter.skins?.[0]||'default')});`,Spritesheet:`ctx.drawImage(image,\n  column * frameWidth, row * frameHeight,\n  frameWidth, frameHeight,\n  0, 0, frameWidth, frameHeight\n);`,GIF:'// gifuct-js 解码帧及 disposal\nconst frames = decompressFrames(parseGIF(buffer), true);\n// 按每帧 delay 合成；不能以 img 直接控制逐帧',APNG:'const png = UPNG.decode(buffer);\nconst frames = UPNG.toRGBA8(png);\n// png.frames[i].delay 为每帧时长（ms）',WebP:'// 解析 RIFF / ANMF\n// 按 duration、blend、disposal 合成帧\n// 平均 FPS 不代表每帧时长相同'}[m.format]||'// 参见对应格式官方文档';
    root.innerHTML=`<h2>Runtime API</h2><p class="empty-small" style="padding:0">${esc(m.runtime)}<br/>下面为当前格式的集成参考，不执行输入代码。</p><pre class="api-code" id="api-code">${esc(code)}</pre><button id="copy-code" style="font-size:11px">${icon('copy')}复制示例</button><div class="config-section api-links"><a href="${docs[m.format]}" target="_blank" rel="noopener">查看官方 API 文档 ↗</a><p class="empty-small">支持能力受素材结构、导出选项及播放器版本影响。界面仅暴露当前素材中实际识别到的动态字段。</p></div>`;$('#copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(code);toast('API 示例已复制');}catch{toast('浏览器不允许访问剪贴板，请手动选择代码。');}};
  }
  if(tab!=='api'){root.insertAdjacentHTML('beforeend',dependencyControls());bindRecovery();}
  refreshIcons();
}
async function replaceResource(r,value,type){
  if(loading||!adapter)return;
  const target=adapter;await setPlaying(false);seekVersion++;
  while(busy)await new Promise(resolve=>setTimeout(resolve,10));
  if(adapter!==target||loading)return;
  busy=true;
  try{if(type==='image'){const img=await imageFrom(value);pixelBudget(img.naturalWidth,img.naturalHeight);}else assert(typeof value==='string'&&value.length<=20000,'替换文字过长。');
    if(adapter!==target||loading)return;await target.replace(r.id,value,type);replaceValues[r.id]={type,value};await target.seek(state.time);toast('替换已应用，仅影响本次预览');}
  catch(e){if(e.fatal){disposeAdapter(target);if(adapter===target){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];adapter=null;renderInspector();updateTransport();$('#status-note').textContent='播放器恢复失败，请重新加载素材。';}}toast(`替换失败：${e.message}`);}
  finally{busy=false;}
}
async function downloadSample(){
  const entry=active;if(!entry)return;const bundle=await getBundle(entry);
  if(bundle.length===1)download(entry.name,await bundle[0].arrayBuffer(),'application/octet-stream');
  else{const {default:JSZip}=await import('jszip'),zip=new JSZip();for(const f of bundle)zip.file(pathOf(f),await f.arrayBuffer());download(stem(entry.name)+'-bundle.zip',await zip.generateAsync({type:'uint8array'}),'application/zip');}
  toast('示例文件已下载');
}
async function hashFile(f){const digest=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
async function bundleManifest(files,primary){
  const list=[];for(const file of files)list.push({path:manifestPath(file,primary),size:file.size,sha256:await hashFile(file)});
  return list.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
async function exportRecord(report=false){
  const target=adapter,entry=active;if(!target||!entry?.file||loading||busy)return toast('请等待当前素材准备完成。');
  // Freeze every field before the first await; a subsequent selection cannot change the export.
  const record={kind:'motionscope-config',schemaVersion:2,createdAt:new Date().toISOString(),file:{name:entry.file.name,size:entry.file.size},format:target.meta.format,settings:{...state,playing:false},grid:entry.grid?{...entry.grid}:null,adapterSettings:structuredClone(target.getSettings?.()||{}),replacements:Object.fromEntries(Object.entries(replaceValues).map(([k,v])=>[k,v.type==='image'?{type:'image',requiresReselect:true}:{...v}])),...(report?{metadata:structuredClone(target.meta),diagnostics:structuredClone(target.getDiagnostics?.()||null),warnings:[...(target.warnings||[])],environment:{userAgent:navigator.userAgent,devicePixelRatio:devicePixelRatio},sampleSource:entry.demo?entry.source:'本地文件',note:'报告只记录浏览器预览状态，不代表 App 真机验收通过。'}:{})};
  const name=entry.name,bundle=[...entry.bundle],file=entry.file;
  try{record.file.sha256=await hashFile(file);record.bundle=await bundleManifest(bundle,file);download(`${stem(name)}.${report?'report':'motion'}.json`,record);toast('已导出配置及素材包哈希；图片和原素材不会打包。');}catch(e){toast(`导出失败：${e.message}`);}
}
async function restoreConfig(record){
  const target=adapter,entry=active;
  assert(target&&entry?.file&&!loading,'请先打开原素材，再导入检查配置。');
  assert(record&&[1,2].includes(record.schemaVersion),'配置版本不支持。');
  assert(!record.format||record.format===target.meta.format,'配置协议或格式与当前预览不一致。');
  const stillCurrent=()=>assert(adapter===target&&active===entry&&!loading,'素材已切换，恢复操作已取消。');
  assert(await hashFile(entry.file)===record.file?.sha256,'配置与当前素材哈希不匹配，请先打开同一份素材。');
  if(record.schemaVersion===2){
    assert(Array.isArray(record.bundle)&&record.bundle.length<=500,'配置素材清单无效。');
    const current=await bundleManifest(entry.bundle,entry.file);
    const expected=record.bundle.map(f=>({path:f.path,size:f.size,sha256:f.sha256})).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
    assert(JSON.stringify(expected)===JSON.stringify(current),'配套资源哈希不匹配，请打开同一素材包。');
  }
  stillCurrent();await setPlaying(false);stillCurrent();
  while(busy)await new Promise(resolve=>setTimeout(resolve,10));stillCurrent();
  if(record.grid&&target.configure){target.configure(record.grid);entry.grid={...record.grid};}
  if(target.restoreSettings)target.restoreSettings(record.adapterSettings||{});
  validateMeta(target.meta);
  // Geometry/animation selection determines duration: normalize only after both.
  const settings=normalizeSettings(record.settings||{},target.meta.duration);Object.assign(state,settings);
  for(const [id,v] of Object.entries(record.replacements||{})){
    stillCurrent();if(v?.type==='text'&&target.resources.some(r=>r.id===id&&['text','imageText'].includes(r.type)))await replaceResource({id},String(v.value),'text');
  }
  stillCurrent();applyBackground(state.background);$('#bg-color').value=state.color;$('#stage').style.setProperty('--custom-bg',state.color);$('#zoom').value=state.zoom;$('#speed').value=state.speed;target.setSpeed?.(state.speed);$('#bounds').setAttribute('aria-pressed',state.border);$('#artboard').classList.toggle('bordered',state.border);$('#loop').classList.toggle('on',state.loop);$('#loop').setAttribute('aria-pressed',state.loop);
  syncRange();$('#stage-size').textContent=`${target.meta.width} × ${target.meta.height}`;await seek(settings.time);stillCurrent();fit();renderInspector();toast(record.schemaVersion===1?'旧版配置已恢复，仅验证主文件哈希；建议重新导出。':'配置已恢复；替换图片与场景截图需重新选择。');
}
async function screenshot(){
  const target=adapter,entry=active;if(!target||!entry||loading)return;
  await setPlaying(false);if(adapter!==target||active!==entry||loading)return;
  const version=seekVersion+1;await seek(state.time);if(adapter!==target||active!==entry||loading||version!==seekVersion)return toast('当前帧已切换，请重新截图。');
  try{
    const name=`${stem(entry.name)}-frame-${currentFrame()}.png`,snapshot=target.snapshot();let canvas;
    if(snapshot.svg){
      const width=target.meta.width,height=target.meta.height,svg=snapshot.svg.cloneNode(true);svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
      const u=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
      try{const img=new window.Image();img.src=u;await img.decode();canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(img,0,0,width,height);}finally{URL.revokeObjectURL(u);}
    }else if(snapshot.canvas){canvas=document.createElement('canvas');canvas.width=snapshot.canvas.width;canvas.height=snapshot.canvas.height;canvas.getContext('2d').drawImage(snapshot.canvas,0,0);}
    if(!canvas)throw new Error('当前播放器未提供可导出的画布。');
    canvas.toBlob(blob=>{if(!blob)return toast('当前帧无法导出。');download(name,blob,'image/png');toast('已导出当前透明帧 PNG（不包含预览背景）');});
  }catch(e){toast(`截图失败：${e.message}`);}
}

function applyBackground(bg){state.background=bg;$('#stage').dataset.bg=bg;$('#stage-mode').textContent=({checker:'透明背景',white:'白色背景',dark:'深色背景',custom:'自定义背景',scene:'场景背景'})[bg];document.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('selected',b.dataset.bg===bg));}
function showDialog(title,body){$('#dialog-title').textContent=title;$('#dialog-body').innerHTML=body;$('#dialog').showModal();refreshIcons();}
function capabilities(){showDialog('格式支持与能力边界',`<p>所有播放器随站点部署，导入文件在浏览器内处理。格式支持不代表全部版本、全部导出特性均兼容。</p><table><thead><tr><th>格式</th><th>默认示例</th><th>时间定位</th><th>特有能力 / 边界</th></tr></thead><tbody>${[['Lottie','原创礼盒','逐帧','图片 / 文字替换；不执行 AE 表达式'],['PAG','官方标志','按文件帧率','WASM、文本 / 图片替换；依赖本机字体'],['SVGA','官方玫瑰','逐帧','图片 key 替换及叠加文字；音频不播放'],['VAP','官方融合礼物','视频近似定位','MP4 内嵌 vapc / 配套 JSON；动态 tag 注入，默认静音'],['YYEVA','官方动态融合','视频近似定位','MP4 内嵌元数据；文字 / 图片注入'],['Spine','原创吉祥物','30 FPS 采样','4.2 JSON / skel + atlas + 纹理；动作 / 皮肤 / 调试'],['Spritesheet','原创闪光','按配置逐帧','规则网格、行列、帧数、FPS、原图 / 网格'],['APNG','原创星环','逐帧','按实际帧时长合成，平均 FPS'],['WebP','原创星环','逐帧','ANMF 帧解析与 blend / disposal'],['GIF','原创星环','逐帧','gifuct-js 解码与 disposal 合成']].map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p>单文件最大 100 MB，单次导入最多 500 个文件 / 250 MB；动图解码像素预算约 240 MB。网页结果只用于浏览器验收，不能替代 App 真机测试。</p><p>Spine Runtime 使用独立许可：<a href="https://esotericsoftware.com/spine-runtimes-license" target="_blank" rel="noopener">Spine Runtimes License</a>。默认文件来源见素材信息和项目 THIRD_PARTY_NOTICES.md。</p>`);}
function guide(){showDialog('从素材到验收，只需四步',`<h3>01 · 导入原始素材</h3><p>拖入文件，或点击导入。Lottie 图片、Spine atlas 与纹理、VAP 支持 MP4 内嵌 vapc 或配套 JSON。ZIP 和 dotLottie 自动解包，每个素材包独立；缺少文件可使用「补充依赖」。左侧每种格式都有可下载示例。</p><h3>02 · 检查每一帧</h3><p>Space 播放 / 暂停，← → 逐帧。支持多背景、缩放、边界和 A–B 区间。视频定位是近似定位；Spine 时间线为 30 FPS 检查采样。</p><h3>03 · 检查动态资源</h3><p>在右侧「动态资源」替换文字和图片，或配置雪碧图、Spine 动作与皮肤。未识别可替换字段时会明确提示；重置按钮恢复原文件。</p><h3>04 · 交接给同事</h3><p>导出报告记录主文件及配套素材 SHA-256、元信息、播放器版本、时间点和预览设置。配置会包含输入的文字，但不包含素材、替换图片或背景截图。通过其他渠道发送素材后，同事先导入相同素材，再恢复配置。</p><button id="restore-config">${icon('upload')}导入检查配置</button><h3>隐私与网络</h3><p>没有账号、云端素材库或服务器。站点加载及内置示例来自当前站点；本地素材不会自动上传。Lottie 远程图片不自动请求，请一并导入本地依赖；外部字体使用系统字体。关闭页面后导入素材不保留。</p>`);$('#restore-config').onclick=()=>{$('#dialog').close();$('#config-input').click();};}

for(const id of ['upload-main','add-files'])$('#'+id).onclick=()=>{attachTarget=null;$('#file-input').click();};$('#upload-folder').onclick=()=>{attachTarget=null;$('#folder-input').click();};$('#file-input').onchange=e=>importFiles(e.target.files);$('#file-input').addEventListener('cancel',()=>{attachTarget=null;});$('#folder-input').onchange=e=>importFiles(e.target.files);$('#search').oninput=renderLibrary;$('#file-list').onclick=e=>{const b=e.target.closest('[data-id]');if(b)load(entries.find(x=>x.id===b.dataset.id));};
$('#play').onclick=()=>{if(loading||busy||!adapter)return;if(state.time>=adapter.meta.duration-.05&&!state.playing)seek(state.rangeStart,false).then(()=>setPlaying(true));else setPlaying(!state.playing);};$('#first').onclick=()=>seek(0);$('#last').onclick=()=>{if(adapter)seek(adapter.frameTime?adapter.frameTime(adapter.meta.frames-1):(adapter.meta.frames-1)/adapter.meta.fps);};$('#previous').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#timeline').oninput=e=>seek(+e.target.value/1000*adapter.meta.duration);$('#speed').onchange=e=>{state.speed=+e.target.value;adapter?.setSpeed?.(state.speed);};$('#loop').onclick=()=>{state.loop=!state.loop;$('#loop').classList.toggle('on',state.loop);$('#loop').setAttribute('aria-pressed',state.loop);};$('#reset').onclick=()=>active&&load(active);$('#screenshot').onclick=screenshot;$('#fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('#preview').requestFullscreen().catch(e=>toast(e.message));};
document.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>applyBackground(b.dataset.bg));$('#bg-color').oninput=e=>{state.color=e.target.value;$('#stage').style.setProperty('--custom-bg',state.color);applyBackground('custom');};let sceneURL;$('#scene-bg').onclick=()=>$('#scene-input').click();$('#scene-input').onchange=e=>{const file=e.target.files[0];if(!file)return;if(sceneURL)URL.revokeObjectURL(sceneURL);sceneURL=URL.createObjectURL(file);$('#stage').style.setProperty('--scene-image',`url("${sceneURL}")`);applyBackground('scene');};$('#zoom').onchange=e=>{state.zoom=e.target.value;fit();};$('#bounds').onclick=()=>{state.border=!state.border;$('#bounds').setAttribute('aria-pressed',state.border);$('#artboard').classList.toggle('bordered',state.border);};
$('#range-toggle').onclick=()=>{const el=$('#range-settings');el.hidden=!el.hidden;el.style.display=el.hidden?'none':'flex';};$('#apply-range').onclick=()=>{const a=+$('#range-a').value,b=+$('#range-b').value;if(!adapter||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>adapter.meta.duration+1e-8)return toast('区间需满足 0 ≤ 起点 < 终点 ≤ 动画时长。');state.rangeStart=a;state.rangeEnd=Math.min(b,adapter.meta.duration);syncRange();seek(a);toast('A–B 区间已应用');};$('#clear-range').onclick=()=>{state.rangeStart=0;state.rangeEnd=null;syncRange();toast('已恢复完整时间线');};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-selected',t===b);});renderInspector();});$('#export-top').onclick=()=>exportRecord(true);$('#export-config').onclick=()=>exportRecord(false);$('#restore-config-direct').onclick=()=>$('#config-input').click();$('#nav-capabilities').onclick=capabilities;$('#nav-guide').onclick=guide;$('#nav-workbench').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});$('#dialog-close').onclick=()=>$('#dialog').close();$('#dialog').onclick=e=>{if(e.target===$('#dialog'))$('#dialog').close();};$('#config-input').onchange=async e=>{try{await restoreConfig(JSON.parse(await e.target.files[0].text()));}catch(err){toast(err.message);}e.target.value='';};
let dragDepth=0;window.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();dragDepth++;$('#drop-overlay').classList.add('visible');}});window.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;$('#drop-overlay').classList.remove('visible');}});window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>{e.preventDefault();dragDepth=0;$('#drop-overlay').classList.remove('visible');attachTarget=null;importFiles(e.dataTransfer.files);});
window.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('#dialog').open)return;if((e.metaKey||e.ctrlKey)&&e.key==='o'){e.preventDefault();attachTarget=null;$('#file-input').click();}else if(e.code==='Space'){e.preventDefault();if(!loading&&!busy)setPlaying(!state.playing);}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}else if(e.key==='ArrowRight'){e.preventDefault();step(1);}});new ResizeObserver(fit).observe($('#stage-center'));window.addEventListener('beforeunload',()=>{disposeAdapter(adapter);urls.forEach(u=>URL.revokeObjectURL(u));if(sceneURL)URL.revokeObjectURL(sceneURL);});
renderLibrary();refreshIcons();load(samples[0]);requestAnimationFrame(tick);
