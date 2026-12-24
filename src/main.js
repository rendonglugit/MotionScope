import './style.css';
import './workbench.css';
import {createLatestTask} from './adapters/video-frame-driver.js';
import {createIcons,Activity,Upload,Plus,Search,Play,Pause,SkipBack,SkipForward,Repeat,RotateCcw,Maximize,Scan,Download,ShieldCheck,Info,ChevronLeft,ChevronRight,FileJson,Image,Code,FolderOpen,X,Copy,BookOpen,Check,Layers,MousePointer2,Camera,ArrowUpRight,Pin,GitCompareArrows,Flag,Trash2} from 'lucide';
import {basename,bytes,classify,computeContainerMediaTransform,computeStageLayout,DEVICE_PRESETS,download,escapeHTML as esc,expandFiles,ext,frameAt,frameTime,resourceURL,stem,normalizeSettings,validateMeta,pathOf,manifestPath,reconcileTimeline,assert,imageFrom,pixelBudget} from './core.js';
import {assertRasterBlob} from './raster-budget.js';
import {planImports,ensureSessionBudget} from './import-planner.js';
import {demoData} from './demo.js';
import {normalizeReview,reviewSummary,reviewContext,frameDifference,BUDGET_FIELDS,SEVERITY,reviewMarkdown,invalidateReview,hasReviewEdits,comparisonReason} from './review.js';
import {reviewCounts,reviewPanel} from './review-panel.js';
import {snapshotCanvas,MAX_COMPARE_PIXELS} from './frame-capture.js';
import {deviceOverlay,sceneMockup} from './scenes.js';
import {dynamicSlots,slotKey,createDynamicCase,normalizeOptions,normalizedBinding,bindingFor,portableDynamic,normalizePortable,caseSummary,imageInput,presetText,presetImage,restorePresetImage,prepareDynamic,hasDynamicEdits,appliedChanged,ensureDynamicBudget} from './dynamic.js';
import {dynamicPanel} from './dynamic-panel.js';
const icons={Activity,Upload,Plus,Search,Play,Pause,SkipBack,SkipForward,Repeat,RotateCcw,Maximize,Scan,Download,ShieldCheck,Info,ChevronLeft,ChevronRight,FileJson,Image,Code,FolderOpen,X,Copy,BookOpen,Check,Layers,MousePointer2,Camera,ArrowUpRight,Pin,GitCompareArrows,Flag,Trash2};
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
 {format:'PAG',name:'pag-text.pag',label:'PAG 可编辑文字',files:['pag-text.pag'],source:'Tencent / libpag 官方 API 示例 test2.pag · Apache-2.0',url:'https://github.com/Tencent/libpag/blob/8a63822b0f64f899f07e36ca9f6a183adb7e5525/assets/test2.pag'},
 {format:'PAG',name:'pag-image.pag',label:'PAG 可编辑图片',files:['pag-image.pag'],source:'Tencent / libpag 官方 API 示例 replacement.pag · Apache-2.0',url:'https://github.com/Tencent/libpag/blob/8a63822b0f64f899f07e36ca9f6a183adb7e5525/assets/replacement.pag'},
].map((s,i)=>({...s,id:`demo-${i}`,demo:true}));
let entries=[...samples],active=null,adapter=null,urls=[],tab='overview',loading=false,loadId=0;
let libraryMode='all',reference=null,view='preview';
let state={time:0,playing:false,speed:1,loop:true,background:'checker',color:'#eae6f3',zoom:'fit',border:false,rangeStart:0,rangeEnd:null,stageMode:'inspect',device:'none',canvasWidth:null,canvasHeight:null,containerX:null,containerY:null,containerWidth:null,containerHeight:null,containerFit:'contain'};
let autoDevice=false,focusPlayer=false,lastPhoneBg='checker';
const isSceneMode=(bg=state.background)=>['room','live','scene'].includes(bg);
const seekTasks=createLatestTask();
let seekVersion=0;
let busy=false,importing=false,attachTarget=null,playVersion=0,lastTick=performance.now(),lastUI=0;
document.querySelector('#app').innerHTML=`
<header><div class="brand"><div class="brand-mark">${icon('activity')}</div><span>Motion<span>Scope</span></span><small>BETA</small></div><nav aria-label="主导航"><button class="active" id="nav-workbench">预览工作台</button><button id="nav-capabilities">格式支持</button><button id="nav-guide">使用指南</button></nav><div class="header-actions"><label class="theme-control"><span>主题</span><select id="theme-choice" aria-label="界面主题"><option value="system">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select></label><div class="privacy">${icon('shield-check')}文件仅在本地处理</div><button id="export-top" class="quiet">${icon('download')}<span>导出检查报告</span></button></div></header>
<section class="workspace-title"><div><h1>动效验收工作台</h1><p>本地预览 · 逐帧检查 · 版本对比 · 验收交接</p></div><button class="primary" id="upload-main">${icon('upload')}导入素材 <kbd style="background:#ffffff20;border-color:#ffffff30;color:white">⌘ O</kbd></button></section>
<div class="mobile-views" role="tablist" aria-label="工作区"><button role="tab" data-view="library" aria-selected="false">素材</button><button role="tab" data-view="preview" aria-selected="true">预览</button><button role="tab" data-view="inspect" aria-selected="false">检查</button></div><main class="shell"><aside class="panel sidebar"><div class="panel-heading"><span>素材库 <span id="file-count" class="count">10</span></span><button class="icon quiet" id="add-files" aria-label="添加素材">${icon('plus')}</button></div><div class="library-filter"><input class="search" id="search" type="search" placeholder="搜索文件或格式…" aria-label="搜索素材"/></div><div class="library-types" role="group" aria-label="素材来源"><button data-library="all" aria-pressed="true">全部</button><button data-library="local" aria-pressed="false">本地</button><button data-library="demo" aria-pressed="false">示例</button></div><div class="section-label" id="library-label">素材列表</div><div id="file-list" class="file-list"></div><div class="sidebar-bottom"><button id="upload-folder">${icon('folder-open')}导入文件夹 / 素材包</button><p>支持拖拽 · ZIP 自动解包</p></div></aside>
<section class="center"><div class="panel preview" id="preview"><div class="preview-top"><div class="current-file">${icon('file-json')}<strong id="current-name">星光礼盒.json</strong><span class="badge" id="current-format">LOTTIE</span></div><div class="stage-mode-switch" role="tablist" aria-label="预览模式"><button type="button" role="tab" data-stage-mode="inspect" aria-selected="true">纯净预览</button><button type="button" role="tab" data-stage-mode="phone" aria-selected="false">手机模拟</button></div><div class="toolbar"><button class="icon quiet" id="pin-frame" title="固定当前帧为参考" aria-label="固定参考帧">${icon('pin')}</button><button class="icon quiet" id="compare-frame" title="与已固定参考帧对比" aria-label="帧对比">${icon('git-compare-arrows')}</button><button class="icon quiet" id="reset" title="重新加载，恢复素材" aria-label="恢复素材">${icon('rotate-ccw')}</button><button class="icon quiet" id="screenshot" title="导出当前帧 PNG" aria-label="导出当前帧">${icon('camera')}</button><button class="icon quiet" id="fullscreen" title="全屏预览" aria-label="全屏预览">${icon('maximize')}</button></div></div><div class="stage" id="stage" data-bg="checker"><div class="stage-head"><span id="stage-mode">透明背景</span><span id="stage-size" class="mono">512 × 512</span></div><div class="stage-center" id="stage-center"><div id="scene-viewport" class="scene-viewport"><div id="scene-frame" class="scene-frame"><div id="scene-mock" class="scene-mock" hidden aria-hidden="true"></div><div class="artboard" id="artboard"><div id="artboard-media" class="artboard-media"></div>${['nw','n','ne','e','se','s','sw','w'].map(d=>`<button type="button" class="resize-handle" data-resize="${d}" aria-label="调整播放器尺寸 (${d})" title="拖拽调整播放器尺寸 · 双击重置"></button>`).join('')}</div><div id="device-overlay" class="device-overlay" hidden aria-hidden="true"></div></div></div></div><div class="stage-foot"><span id="stage-caption">拖入文件，开始检查</span><span>本地预览 · 不上传素材</span></div><div class="loading" id="loading"><div class="spinner"></div><span id="loading-text">正在准备播放器…</span></div></div><div id="reference-bar" class="reference-bar" hidden><span id="reference-info"></span><button id="pin-bar">固定参考帧</button><button id="compare-bar">对比当前帧</button><button class="quiet" id="clear-reference" aria-label="清除参考帧">清除</button></div><div class="playback"><div class="timeline-labels"><span>时间线 <strong id="frame-label" class="mono" title="帧索引从 0 开始">FRAME 000 / 120</strong></span><span id="fps-label" class="mono">30 FPS</span><div class="timeline-actions"><label class="frame-jump">跳帧<input id="frame-jump" type="number" min="0" step="1" value="0" aria-label="输入目标帧（从零开始）"/></label><button id="mark-frame" class="quiet" title="标记当前时间点" aria-label="标记当前帧">${icon('flag')}标记</button></div></div><input id="timeline" class="timeline" type="range" min="0" max="1000" value="0" step="1" aria-label="动画时间线"/><div class="mark-track" id="mark-track" hidden aria-label="时间点标记"></div><div class="transport"><div class="transport-group"><button id="first" title="第一帧" aria-label="第一帧">${icon('skip-back')}</button><button id="previous" title="上一帧 ←" aria-label="上一帧">${icon('chevron-left')}</button><button id="play" class="play" title="播放 / 暂停 空格" aria-label="播放">${icon('play')}</button><button id="next" title="下一帧 →" aria-label="下一帧">${icon('chevron-right')}</button><button id="last" title="最后一帧" aria-label="最后一帧">${icon('skip-forward')}</button></div><span id="time-display" class="time mono">00:00.00 / 00:04.00</span><div class="transport-group"><select id="speed" aria-label="播放速度"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1.0×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select><button id="loop" class="on" title="循环播放" aria-label="循环播放" aria-pressed="true">${icon('repeat')}</button></div></div></div><div class="stage-settings"><span>背景</span><div class="swatches"><button class="swatch selected" data-bg="checker" title="透明棋盘" aria-label="透明棋盘背景"></button><button class="swatch" data-bg="white" title="白色" aria-label="白色背景"></button><button class="swatch" data-bg="dark" title="深色" aria-label="深色背景"></button><input id="bg-color" type="color" value="#eae6f3" aria-label="自定义背景色"/></div><select id="device-model" aria-label="手机机型" hidden>${Object.entries(DEVICE_PRESETS).map(([id,d])=>`<option value="${id}">${esc(d.label)}</option>`).join('')}<option value="custom" hidden>自定义 / 截图尺寸</option></select><select id="scene-preset" aria-label="场景模拟" hidden><option value="">纯背景</option><option value="room">语聊房</option><option value="live">直播间</option></select><button id="scene-bg" class="quiet" title="导入房间截图作为背景" hidden>${icon('image')}背景图</button><button id="focus-player" class="quiet" title="放大并居中到播放器区域" hidden>聚焦播放器</button><div class="divider"></div><span>缩放</span><select class="zoom" id="zoom" aria-label="预览缩放"><option value="fit">适应画布</option><option value="0.5">50%</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select><button class="quiet" id="container-toggle" aria-expanded="false" hidden>播放器</button><button class="quiet" id="bounds" aria-pressed="false">${icon('scan')}边界</button><button class="quiet" id="range-toggle" aria-expanded="false">A–B 区间</button><span id="range-chip" class="range-chip" hidden></span></div><div id="container-settings" class="stage-settings" hidden style="display:none;border-top:1px solid var(--line)"><label>播放器预设 <select id="container-preset" class="form-input" style="width:auto;margin:0;padding:3px 6px;font-size:11px"><option value="match">匹配素材</option><option value="fill-canvas">铺满屏幕</option><option value="9:19.5">全面屏 9:19.5</option><option value="9:16">竖屏 9:16</option><option value="16:9">横屏 16:9</option><option value="1:1">1:1 方形</option></select></label><span id="container-pos-fields" class="container-pos-fields" hidden><label>X <input id="container-x" type="number" min="-8192" max="8192" step="1" class="frame-input"/> px</label><label>Y <input id="container-y" type="number" min="-8192" max="8192" step="1" class="frame-input"/> px</label><select id="container-align" class="form-input" aria-label="快速定位" style="width:auto;margin:0;padding:3px 6px;font-size:11px"><option value="">快速定位…</option><option value="center">居中</option><option value="fill">铺满屏幕</option><option value="top-banner">顶部进场区</option><option value="bottom-gift">底部礼物区</option><option value="host-seat">语聊房 · 主持位</option><option value="seat-1">语聊房 · 1 号麦位</option></select></span><label>宽 <input id="container-w" type="number" min="1" max="8192" step="1" class="frame-input"/> px</label><label>高 <input id="container-h" type="number" min="1" max="8192" step="1" class="frame-input"/> px</label><label>填充 <select id="container-fit" class="form-input" style="width:auto;margin:0;padding:3px 6px;font-size:11px"><option value="contain">Contain 完整</option><option value="cover">Cover 裁剪</option><option value="fill">Fill 拉伸</option></select></label><button id="container-reset" class="quiet">重置</button></div><div id="range-settings" class="stage-settings" hidden style="display:none;border-top:1px solid var(--line)"><label>起点 <input id="range-a" type="number" min="0" value="0" step="0.01" class="frame-input"/> s</label><label>终点 <input id="range-b" type="number" min="0" value="4" step="0.01" class="frame-input"/> s</label><button id="set-range-a" title="将当前时间设为起点（I）">设 A</button><button id="set-range-b" title="将当前时间设为终点（O）">设 B</button><button id="apply-range">应用区间</button><button id="clear-range" class="quiet">清除</button></div></div><div class="note-bar"><span class="dot"></span><span id="status-note">本地解码，无需上传。选择左侧示例，探索不同格式。</span></div></section>
<aside class="panel right"><div class="tabs" role="tablist" aria-label="检查面板"><button data-tab="overview" class="active" role="tab" aria-selected="true">素材信息</button><button data-tab="resources" role="tab" aria-selected="false">动态资源</button><button data-tab="review" role="tab" aria-selected="false">验收</button><button data-tab="api" role="tab" aria-selected="false">API</button></div><div id="inspector" class="inspector"></div><div class="inspector-bottom"><button id="restore-config-direct" class="quiet">恢复配置</button><button id="export-config">${icon('file-json')}导出配置</button></div></aside></main>
<footer><div class="formats-line"><span>支持格式</span>${formats.map(f=>`<span>${f}</span>`).join('')}</div><span><kbd>Space</kbd> 播放 <kbd>←</kbd><kbd>→</kbd> 逐帧 · MotionScope v0.3.1</span></footer>
<input id="file-input" type="file" multiple hidden accept=".pag,.svga,.json,.lottie,.zip,.skel,.atlas,.mp4,.png,.apng,.webp,.gif,.jpg,.jpeg"/><input id="folder-input" type="file" webkitdirectory multiple hidden/><input id="scene-input" type="file" accept="image/*" hidden/><input id="config-input" type="file" accept=".json" hidden/>
<dialog id="dialog"><div class="dialog-head"><h2 id="dialog-title"></h2><button class="icon quiet" id="dialog-close" aria-label="关闭">${icon('x')}</button></div><div class="dialog-body" id="dialog-body"></div></dialog><div class="drop-overlay" id="drop-overlay">松开文件，开始预览</div><div id="toast" class="toast" role="status"></div>`;

const systemTheme=matchMedia('(prefers-color-scheme: dark)');
const narrow=matchMedia('(max-width: 900px)');
let theme='system';try{const saved=localStorage.getItem('motionscope.theme');if(['system','light','dark'].includes(saved))theme=saved;}catch{}
function applyTheme(){
  const dark=theme==='dark'||theme==='system'&&systemTheme.matches;
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name=theme-color]').content=dark?'#111419':'#f2f4f7';
  $('#theme-choice').value=theme;
}
function setView(next){view=next;$('#app').dataset.view=next;document.querySelectorAll('.mobile-views [data-view]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.view===next)));if(next==='preview')requestAnimationFrame(fit);}
function setTab(next){tab=next;document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-selected',String(b.dataset.tab===tab));});renderInspector();}
function invalidate(entry,reason){return invalidateReview(entry?.review,reason);}
function checkDynamicStorage(entry,next){
  ensureDynamicBudget(entries.map(e=>e===entry?next:e.dynamicCase));
}
function syncStageSize(target=adapter){
  if(!target)return;
  const size=target.displaySize?.()||target.meta,mw=size.width||0,mh=size.height||0;
  if(state.stageMode==='inspect'){
    $('#stage-size').textContent=`${mw||'?'} × ${mh||'?'}`;
    return;
  }
  const cw=state.containerWidth||mw,ch=state.containerHeight||mh;
  const hasDevice=Number.isFinite(state.canvasWidth)&&state.canvasWidth>0&&Number.isFinite(state.canvasHeight)&&state.canvasHeight>0;
  if(hasDevice||(cw&&ch&&mw&&mh&&(cw!==mw||ch!==mh))){
    const dLabel=state.device!=='none'&&state.device!=='custom'?DEVICE_PRESETS[state.device]?.label.split(' · ')[0]:'屏幕';
    $('#stage-size').textContent=[hasDevice?`${dLabel} ${state.canvasWidth}×${state.canvasHeight}`:null,`播放器 ${cw}×${ch}`,`素材 ${mw}×${mh}`].filter(Boolean).join(' · ');
  }else{
    $('#stage-size').textContent=`${mw||'?'} × ${mh||'?'}`;
  }
}
function getReview(entry=active){if(!entry)return normalizeReview();return entry.review??=normalizeReview();}
function currentContext(){return reviewContext(adapter.meta,adapter.getSettings?.()||{},active?.grid||adapter.grid||null);}
function currentConditions(){const settings=adapter.getSettings?.()||{};return [state.background,settings.skin,settings.extraSkins?.join('+'),settings.mode,settings.debug?'骨骼调试':null,getCase().applied.size?`动态替换 ${getCase().applied.size} 项`:null].filter(Boolean).join(' · ');}
function updateReference(){
  $('#reference-bar').hidden=!reference&&!narrow.matches;const label=reference?`A 参考 · ${reference.info.name} · F${reference.info.frame} / ${reference.info.time.toFixed(3)}s`:'固定一帧，对比版本';if($('#reference-info').textContent!==label)$('#reference-info').textContent=label;
  $('#pin-frame').classList.toggle('on',!!reference);$('#pin-frame').setAttribute('aria-pressed',String(!!reference));
  $('#compare-frame').disabled=!adapter||!reference||loading;$('#compare-bar').disabled=!adapter||!reference||loading;$('#compare-bar').hidden=!reference;$('#clear-reference').hidden=!reference;$('#pin-bar').disabled=!adapter||loading;$('#pin-bar').textContent=reference?'更新 A':'固定参考帧';
}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('visible'),4500);}
function formatTime(t){const m=Math.floor(t/60),s=t%60;return `${String(m).padStart(2,'0')}:${s.toFixed(2).padStart(5,'0')}`;}
function renderLibrary(){
  const q=$('#search').value.trim().toLowerCase(),shown=entries.filter(e=>(libraryMode==='all'||(libraryMode==='demo')===!!e.demo)&&`${e.name} ${e.format} ${e.label||''}`.toLowerCase().includes(q));
  $('#file-count').textContent=entries.length;$('#library-label').textContent=`${shown.length} 项 · ${entries.filter(e=>!e.demo).length} 本地素材`;
  document.querySelectorAll('[data-library]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.library===libraryMode)));
  $('#file-list').innerHTML=shown.length?shown.map(e=>{const count=e.review?reviewSummary(e.review).unresolved:0;return `<div class="file-row"><button class="file ${active?.id===e.id?'active':''}" data-id="${esc(e.id)}" aria-current="${active?.id===e.id?'true':'false'}" title="${esc(e.name)}"><span class="format-icon" data-format="${esc(e.format)}">${e.format==='Spritesheet'?'SPR':esc(e.format.slice(0,4).toUpperCase())}</span><span class="file-info"><span class="file-name">${esc(e.label||e.name)}</span><span class="file-sub">${esc(e.format)}<span>·</span>${e.demo?'示例':bytes(e.file.size)}</span>${count?`<span class="file-status">${count} 未解决问题</span>`:''}</span>${active?.id===e.id?'<span class="selected-dot"></span>':''}</button>${e.demo?'':`<button class="remove-file" data-remove="${esc(e.id)}" aria-label="移除 ${esc(e.name)}" title="从本次素材库移除">×</button>`}</div>`;}).join(''):'<div class="library-empty">没有匹配素材。<br>导入文件或切换素材来源。</div>';
}
async function removeEntry(id){
  if(loading||importing||busy)return toast('请等待当前操作完成。');
  const entry=entries.find(e=>e.id===id);if(!entry||entry.demo)return;
  if((hasReviewEdits(entry.review)||hasDynamicEdits(entry.dynamicCase))&&!confirm('移除此素材会清除本次会话中的验收记录、动态替换与业务绑定。继续？'))return;
  // Removal only affects this in-memory list; baseline stays pinned.
  entries=entries.filter(e=>e!==entry);
  // Release the removed primary and its unused dependencies even when an older
  // report's legacy import group is still referenced by other entries.
  const retained=new Set(entries.flatMap(e=>e.bundle||[]));
  const removed=new Set((entry.bundle||[]).filter(f=>!retained.has(f)));
  for(const other of entries)if(other.importBundle)other.importBundle=other.importBundle.filter(f=>!removed.has(f));
  if(active===entry){const next=entries.find(e=>!e.demo)||entries[0];if(next){libraryMode=next.demo?'all':'local';await load(next);}}
  renderLibrary();
}

async function getBundle(entry){if(entry.bundle)return entry.bundle;if(entry.demo){if(entry.format==='Lottie'){entry.bundle=[new File([JSON.stringify(demoData())],entry.name,{type:'application/json'})];}else {entry.bundle=await Promise.all(entry.files.map(async path=>{const response=await fetch(`${import.meta.env.BASE_URL}samples/${path}`);if(!response.ok)throw new Error(`示例 ${path} 加载失败 (${response.status})`);return new File([await response.arrayBuffer()],path,{type:path.endsWith('.mp4')?'video/mp4':''});}));}return entry.bundle;}throw new Error("素材包不存在，请重新导入。");}
async function buildAdapter(file,files,host,localUrls,format){if(format==='Lottie')return (await import('./adapters/standard.js')).lottieAdapter(file,files,host,localUrls);if(format==='PAG')return (await import('./adapters/standard.js')).pagAdapter(file,files,host,localUrls);if(format==='SVGA')return (await import('./adapters/standard.js')).svgaAdapter(file,files,host,localUrls);if(format==='Spine')return (await import('./adapters/spine.js')).spineAdapter(file,files,host,localUrls);if(['Video','VAP','YYEVA'].includes(format))return (await import('./adapters/video.js')).videoAdapter(file,files,host,localUrls,format==='Video'?'auto':format);const R=await import('./adapters/raster.js');if(format==='GIF')return R.gifAdapter(file,files,host,localUrls);if(format==='APNG'||format==='PNG')return R.pngAdapter(file,files,host,localUrls);if(format==='WebP')return R.webpAdapter(file,files,host,localUrls);return R.spriteAdapter(file,files,host,localUrls);}
function disposeAdapter(target){try{target?.destroy?.();}catch(e){console.warn('播放器销毁异常',e);}}
async function load(entry){
  if(!entry)return;
  if(loading)return toast('正在加载素材，请稍候。');
  const token=++loadId;seekVersion++;loading=true;setPlaying(false);$('#loading').classList.add('visible');$('#loading-text').textContent=`正在加载 ${entry.format} 播放器…`;
  while(busy)await new Promise(resolve=>setTimeout(resolve,10));
  if(active&&adapter?.getSettings)active.adapterSettings=structuredClone(adapter.getSettings());
  disposeAdapter(adapter);adapter=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];active=entry;state.time=0;state.rangeStart=0;state.rangeEnd=null;state.containerX=null;state.containerY=null;state.containerWidth=null;state.containerHeight=null;$('#current-name').textContent=entry.name;$('#current-format').textContent=entry.format.toUpperCase();renderLibrary();updateTransport();renderInspector();renderMarks();
  $('#artboard-media').replaceChildren();$('#artboard-media').style.cssText='';$('#artboard').style.cssText='';$('#artboard').classList.toggle('bordered',state.border);
  try {
    const bundle=await getBundle(entry);entry.file=entry.file||bundle[0];if(entry.dependencyError)throw new Error(entry.dependencyError);
    adapter=await buildAdapter(entry.file,bundle,$('#artboard-media'),urls,entry.protocol||(ext(entry.file.name)==='mp4'&&!entry.demo?'Video':entry.format));
    if(token!==loadId)return;
    entry.format=adapter.meta.format;$('#current-format').textContent=entry.format.toUpperCase();renderLibrary();
    if(entry.grid&&adapter.configure)adapter.configure(entry.grid);
    validateMeta(adapter.meta);
    if(entry.dynamicFormat&&entry.dynamicFormat!==adapter.meta.format){entry.dynamicCase=createDynamicCase();entry.adapterSettings=null;invalidate(entry,'geometry');}entry.dynamicFormat=adapter.meta.format;
    if(entry.adapterSettings&&adapter.restoreSettings){adapter.restoreSettings(entry.adapterSettings);validateMeta(adapter.meta);}
    const currentCase=getCase(entry),slots=dynamicSlots(adapter.resources);
    if(currentCase.applied.size&&adapter.replaceBatch){
      $('#loading-text').textContent='正在恢复当前素材的动态替换…';
      try{await adapter.replaceBatch(await prepareDynamic(currentCase.applied,slots));}
      catch(e){if(e.fatal)throw e;for(const [k,v] of currentCase.applied)if(!currentCase.draft.has(k))currentCase.draft.set(k,v);currentCase.applied.clear();invalidate(entry,'dynamic');toast('动态替换恢复失败，已保留待应用草稿。');}
    }
    syncStageSize();
    $('#stage-caption').textContent=entry.demo?'内置示例 · '+(entry.label||entry.format):'本地素材 · '+bytes(entry.file.size);
    $('#status-note').textContent=adapter.native?'视频时间定位为近似值；App 效果仍需真机验证。':adapter.meta.frameSource+' · 文件保留在当前浏览器内';
    syncRange();$('#speed').value=state.speed;
    adapter.setSpeed?.(state.speed);await adapter.seek(0);renderInspector();renderMarks();fit();updateTransport();setPlaying(true);
  }catch(error){disposeAdapter(adapter);adapter=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('#artboard').style.cssText='width:100%;height:auto;max-width:420px';$('#artboard-media').style.cssText='';$('#artboard-media').innerHTML=`<div class="error"><strong>这份素材暂时无法预览</strong>${esc(error.message||String(error))}<p style="font-size:11px">配套文件可一起拖入，或打包为 ZIP 后重新导入。</p></div>`;$('#stage-size').textContent='—';$('#status-note').textContent='加载未完成 · 请检查文件、配置及运行时版本';renderInspector();toast(error.message||'加载失败');}
  finally{loading=false;$('#loading').classList.remove('visible');updateTransport();renderMarks();updateReference();}
}
async function importFiles(list){
  if(!list?.length)return;
  if(loading||importing)return toast('请等待当前素材加载完成。');
  importing=true;const supplement=attachTarget;attachTarget=null;
  try{
    const files=await expandFiles(Array.from(list)),{plans,records,files:sourceFiles}=await planImports(files);
    ensureSessionBudget(entries,sourceFiles);
    if(supplement){
      assert(active===supplement&&!supplement.demo,'当前素材已切换，请重新选择依赖。');
      assert(sourceFiles.length,'未选择依赖文件。');
      const merged=[...supplement.bundle,...sourceFiles],paths=merged.map(pathOf);
      assert(new Set(paths).size===paths.length,'依赖存在同路径文件，请重新导入完整素材包。');
      assert(merged.length<=500&&merged.reduce((n,f)=>n+f.size,0)<=250*1024*1024,'素材包超过容量限制。');
      supplement.bundle=merged;supplement.importBundle=[...new Set([...(supplement.importBundle||[]),...merged])];supplement.dependencyError=null;invalidate(supplement,'geometry');await load(supplement);return;
    }
    const added=plans.map(p=>({...p,id:crypto.randomUUID(),name:p.file.name}));
    entries.unshift(...added);renderLibrary();
    if(added.length){
      libraryMode='local';$('#search').value='';setView('preview');
      let entry=added.find(e=>!['PNG','Image'].includes(e.format))||added[0],record=null;
      if(records.length===1){
        // Never select an unrelated file just because it was imported first.
        const candidate=records[0],matches=[];
        for(const e of added.filter(e=>e.file.name===candidate.file?.name&&e.file.size===candidate.file?.size)){
          try{await verifyRecordFiles(candidate,e);matches.push(e);}catch{}
        }
        if(matches.length===1){entry=matches[0];record=candidate;}
      }
      await load(entry);
      if(record&&adapter)await restoreConfig(record);
      else if(records.length)toast(records.length===1?'素材已导入，但报告未匹配到唯一可预览素材。请选中正确素材后恢复配置。':'素材已导入；多个检查配置请逐份恢复。');
    }else if(records.length===1)await restoreConfig(records[0]);
    else if(records.length>1)toast('请一次恢复一个检查配置。');
    else toast('请将依赖与动画一起导入，或使用当前素材的「补充依赖」。');
  }catch(e){toast(e.message);}
  finally{importing=false;$('#file-input').value='';$('#folder-input').value='';}
}
function syncRange(){
  const duration=adapter?.meta.duration||0;
  $('#range-a').value=String(state.rangeStart);$('#range-b').value=String(state.rangeEnd??duration);
  $('#range-a').max=String(duration);$('#range-b').max=String(duration);$('#range-chip').hidden=state.rangeEnd===null;$('#range-chip').textContent=state.rangeEnd!==null?`${state.rangeStart.toFixed(2)}–${state.rangeEnd.toFixed(2)}s`:'';
  $('#range-toggle').classList.toggle('on',state.rangeEnd!==null);
}
function resetTimelineForAdapter(){
  if(!adapter)return;
  Object.assign(state,reconcileTimeline(state,adapter.meta.duration,{reset:true}));
  // A format-specific duration change resets the interval, not just its label.
  state.rangeStart=0;state.rangeEnd=null;syncRange();updateTransport();renderMarks();
}

function syncStageModeUI(){
  const phone=state.stageMode==='phone';
  document.querySelectorAll('[data-stage-mode]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.stageMode===state.stageMode)));
  for(const sel of ['#device-model','#scene-preset','#scene-bg','#focus-player','#container-toggle'])$(sel).hidden=!phone;
  if(!phone){
    focusPlayer=false;
    const cs=$('#container-settings');if(!cs.hidden){cs.hidden=true;cs.style.display='none';$('#container-toggle').setAttribute('aria-expanded','false');}
  }
  $('#focus-player').classList.toggle('on',phone&&focusPlayer);
  $('#focus-player').textContent=focusPlayer?'整机全览':'聚焦播放器';
}
function setStageMode(next){
  if(state.stageMode===next)return;
  state.stageMode=next;
  if(next==='phone'){
    if(state.device==='none'){state.device='iphone16pro';state.canvasWidth=DEVICE_PRESETS.iphone16pro.width;state.canvasHeight=DEVICE_PRESETS.iphone16pro.height;autoDevice=true;}
    if(['room','live','scene'].includes(lastPhoneBg))applyBackground(lastPhoneBg);
    else{syncStageModeUI();fit();}
  }else{
    focusPlayer=false;
    if(['room','live','scene'].includes(state.background)){lastPhoneBg=state.background;applyBackground('checker');}
    else{syncStageModeUI();fit();}
  }
}
function syncDeviceUI(){
  const sel=$('#device-model'),customOpt=sel.querySelector('option[value="custom"]');
  const isCustom=state.device==='custom'&&state.canvasWidth&&state.canvasHeight;
  customOpt.hidden=!isCustom;if(isCustom)customOpt.textContent=`截图尺寸 · ${state.canvasWidth}×${state.canvasHeight}`;
  sel.value=state.device||'none';
  const overlay=$('#device-overlay'),notch=state.stageMode==='phone'?DEVICE_PRESETS[state.device]?.notch:null;
  if(notch&&state.canvasWidth&&state.canvasHeight){overlay.hidden=false;overlay.innerHTML=deviceOverlay(notch,state.canvasWidth,state.canvasHeight);}
  else{overlay.hidden=true;overlay.replaceChildren();}
}
function syncContainerUI(layout){
  const size=adapter?.displaySize?.()||adapter?.meta,mw=size?.width||512,mh=size?.height||512;
  const cw=state.containerWidth||mw,ch=state.containerHeight||mh;
  const cx=layout?layout.containerX:(state.containerX??0),cy=layout?layout.containerY:(state.containerY??0);
  if(document.activeElement!==$('#container-x'))$('#container-x').value=String(cx);
  if(document.activeElement!==$('#container-y'))$('#container-y').value=String(cy);
  if(document.activeElement!==$('#container-w'))$('#container-w').value=String(cw);
  if(document.activeElement!==$('#container-h'))$('#container-h').value=String(ch);
  const hasCanvas=!!layout?.hasCanvas;
  $('#container-pos-fields').hidden=!hasCanvas;
  $('#container-fit').value=state.containerFit;
  $('#container-preset').value=(!state.containerWidth&&!state.containerHeight)?'match':'';
  const customSize=state.stageMode==='phone'&&!!(state.containerWidth||state.containerHeight);
  const customAny=state.stageMode==='phone'&&(customSize||state.containerFit!=='contain'||(hasCanvas&&(state.containerX!==null||state.containerY!==null)));
  $('#artboard').classList.toggle('custom-container',customSize);
  $('#container-toggle').classList.toggle('on',customAny);
  $('#container-toggle').textContent=customSize?`播放器 ${cw}×${ch}`:state.containerFit!=='contain'?`播放器 ${state.containerFit}`:'播放器';
}
function fit(){
  if(!adapter)return;
  const box=$('#stage-center'),viewport=$('#scene-viewport'),frame=$('#scene-frame'),scene=$('#scene-mock'),art=$('#artboard'),media=$('#artboard-media');
  const display=adapter.displaySize?.(),mw=display?.width||adapter.meta.width||512,mh=display?.height||adapter.meta.height||512;
  const availableWidth=Math.max(1,box.clientWidth-24),availableHeight=Math.max(1,box.clientHeight-10);
  const layout=computeStageLayout({stageMode:state.stageMode,availableWidth,availableHeight,canvasWidth:state.canvasWidth,canvasHeight:state.canvasHeight,containerX:state.containerX,containerY:state.containerY,containerWidth:state.containerWidth,containerHeight:state.containerHeight,mediaWidth:mw,mediaHeight:mh,zoom:state.zoom});
  let viewScale=layout.viewScale;
  if(state.stageMode==='phone'&&focusPlayer){
    viewScale=Math.max(0.01,Math.min((availableWidth*0.72)/layout.containerW,(availableHeight*0.72)/layout.containerH,2.5));
  }
  const scaledW=layout.boardW*viewScale,scaledH=layout.boardH*viewScale;
  const inScene=state.stageMode==='phone'&&isSceneMode();
  viewport.style.width=`${scaledW}px`;viewport.style.height=`${scaledH}px`;
  frame.style.width=`${layout.boardW}px`;frame.style.height=`${layout.boardH}px`;
  frame.style.transform=`scale(${viewScale})`;
  frame.classList.toggle('active',layout.hasCanvas||inScene);
  frame.classList.toggle('phone-bezel',state.stageMode==='phone'&&layout.hasCanvas);
  frame.classList.toggle('show-bounds',(layout.hasCanvas||inScene)&&state.border);
  scene.style.width='100%';scene.style.height='100%';
  art.style.width=`${layout.containerW}px`;art.style.height=`${layout.containerH}px`;art.style.maxWidth='';
  if(layout.hasCanvas){art.style.position='absolute';art.style.left=`${layout.containerX}px`;art.style.top=`${layout.containerY}px`;}
  else{art.style.position='relative';art.style.left='';art.style.top='';}
  art.style.transform='';
  media.style.width=`${mw}px`;media.style.height=`${mh}px`;
  const {scaleX,scaleY}=state.stageMode==='phone'?computeContainerMediaTransform(layout.containerW,layout.containerH,mw,mh,state.containerFit):{scaleX:1,scaleY:1};
  media.style.transform=`scale(${scaleX}, ${scaleY})`;
  art.dataset.scale=String(viewScale);
  if(state.stageMode==='phone'&&focusPlayer){
    const cx=(layout.containerX+layout.containerW/2)*viewScale,cy=(layout.containerY+layout.containerH/2)*viewScale;
    requestAnimationFrame(()=>{box.scrollLeft=Math.max(0,cx-box.clientWidth/2);box.scrollTop=Math.max(0,cy-box.clientHeight/2);});
  }
  syncStageModeUI();syncDeviceUI();syncContainerUI(layout);syncStageSize();
}

function currentFrame(){if(!adapter)return 0;if(adapter.delays)return frameAt(adapter.delays,state.time*1000);return Math.min((adapter.meta.frames||1)-1,Math.floor(state.time*(adapter.meta.fps||30)+1e-6));}
function updateTransport(){
  const m=adapter?.meta,frame=currentFrame();$('#frame-label').textContent=m?`FRAME ${String(frame).padStart(3,'0')} / ${esc(m.frames||'—')}`:'FRAME —';$('#fps-label').textContent=m?.fps?`${Number(m.fps.toFixed(2))} FPS${adapter.delays?' AVG':m.format==='Spine'?' 采样':''}`:'—';
  $('#time-display').textContent=`${formatTime(state.time)} / ${formatTime(m?.duration||0)}`;$('#timeline').value=m?Math.round(state.time/m.duration*1000):0;
  const jump=$('#frame-jump');jump.max=String(m?m.frames-1:0);if(document.activeElement!==jump)jump.value=String(frame);
  for(const id of ['play','first','last','previous','next','timeline','screenshot','pin-frame','mark-frame','frame-jump'])$('#'+id).disabled=!adapter||loading;
  if($('#mark-current'))$('#mark-current').textContent=m?`${state.time.toFixed(3)}s · F${frame} · ${currentContext().label}`:'';
  updateReference();
}

function renderPlay(){ $('#play').innerHTML=icon(state.playing?'pause':'play');$('#play').setAttribute('aria-label',state.playing?'暂停':'播放');refreshIcons(); }
async function setPlaying(value){
  const request=++playVersion,target=adapter;state.playing=!!value&&!!target;renderPlay();lastTick=performance.now();
  if(target?.native){try{if(state.playing)await target.play();else target.pause();}catch(e){if(request===playVersion&&adapter===target){state.playing=false;renderPlay();toast(`播放被浏览器阻止，请再点击播放。${e.message||''}`);}}}
}

async function seek(t,pause=true){
  if(!adapter)return false;
  const target=adapter,version=++seekVersion;let completed=false;
  if(pause)await setPlaying(false);
  if(adapter!==target||version!==seekVersion||loading)return false;
  state.time=Math.max(0,Math.min(Number.isFinite(t)?t:0,Math.max(0,target.meta.duration-0.00001)));updateTransport();
  try{await seekTasks.run(async()=>{
    while(busy)await new Promise(resolve=>setTimeout(resolve,10));
    if(adapter!==target||loading||version!==seekVersion)return;
    busy=true;try{await target.seek(state.time);completed=true;}finally{busy=false;}
    if(adapter===target&&version===seekVersion)updateTransport();
  });return completed&&adapter===target&&version===seekVersion;}catch(e){if(adapter===target&&version===seekVersion)toast(e.message);return false;}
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
    let forceUI=false;
    if(!nativeFullLoop&&(t>=end-.001||(target.native&&t<state.time-.1))){
      if(state.loop){t=start;if(target.native)await target.seek(t);}
      else{const finalTime=target.frameTime?target.frameTime(frameAt(target.delays,Math.max(0,end*1000-.001))):Math.floor(Math.max(0,end-0.00001)*(target.meta.fps||30))/(target.meta.fps||30);t=Math.max(start,finalTime);await setPlaying(false);if(target.native)await target.seek(t);forceUI=true;}
    }
    if(adapter!==target||version!==seekVersion||loading)return;
    state.time=Math.max(0,Math.min(t,Math.max(0,target.meta.duration-0.00001)));
    if(!target.native&&!busy){busy=true;try{await target.seek(state.time);}finally{busy=false;}}
    if(forceUI||now-lastUI>50){updateTransport();lastUI=now;}
  }catch(e){if(adapter===target&&version===seekVersion){await setPlaying(false);toast(e.message);}}
  finally{requestAnimationFrame(tick);}
}
function renderMarks(){
  const track=$('#mark-track');track.replaceChildren();track.hidden=true;if(!adapter||!active)return;
  const ctx=currentContext(),duration=adapter.meta.duration,review=getReview();
  review.marks.forEach((m,i)=>{
    if(m.context!==ctx.key||m.time>=duration)return;
    const button=document.createElement('button');button.type='button';button.dataset.severity=m.severity;button.classList.toggle('resolved',m.resolved);button.style.left=`${Math.max(0,Math.min(100,m.time/duration*100))}%`;button.title=`F${m.frame} · ${m.note}`;button.setAttribute('aria-label',button.title);button.onclick=()=>jumpMark(i);track.append(button);
  });track.hidden=!track.childElementCount;
}
async function jumpMark(i){const m=getReview().marks[i];if(!m||!adapter||m.context!==currentContext().key)return toast('请选择对应动作或网格。');setView('preview');await seek(m.time);}
async function openMark(){
  if(!adapter||loading)return;await setPlaying(false);setTab('review');setView('inspect');$('#mark-note')?.focus();
}
function bindReview(){
  const entry=active,review=getReview(entry);
  const current=()=>active===entry&&!!adapter&&!loading;
  $('#copy-review').onclick=async()=>{if(!current())return;const summary=reviewMarkdown(entry.name,adapter.meta,(entry.bundle||[entry.file]).reduce((n,f)=>n+f.size,0),getReview(entry));try{await navigator.clipboard.writeText(summary);toast('验收摘要已复制，可粘贴到群聊或 Issue。');}catch{download(stem(entry.name)+'.review.md',summary,'text/markdown');toast('剪贴板不可用，已下载 Markdown 摘要。');}};
  document.querySelectorAll('[data-check]').forEach(el=>el.onchange=()=>{if(!current())return;review.checks[el.dataset.check]=el.value;el.dataset.status=el.value;$('#review-counters').innerHTML=reviewCounts(review);});
  $('#apply-budget').onclick=()=>{
    if(!current())return;const budget={};for(const [id] of BUDGET_FIELDS){const el=$('#budget-'+id);if(!el.checkValidity())return el.reportValidity();if(el.value!=='')budget[id]=+el.value;}
    const next=normalizeReview({budget}).budget;if(JSON.stringify(next)!==JSON.stringify(review.budget))invalidate(entry,'budget');review.budget=next;renderInspector();toast('已应用规格规则。');
  };
  $('#add-review-mark').onclick=async()=>{
    if(!current()||busy)return;const note=$('#mark-note').value.trim(),severity=$('#mark-severity').value;if(!note)return toast('请输入标记说明。');if(review.marks.length>=100)return toast('单份素材最多 100 条标记。');
    await setPlaying(false);if(!current())return;const ctx=currentContext();
    review.marks.push({note,severity,time:state.time,frame:currentFrame(),context:ctx.key,contextLabel:ctx.label,conditions:currentConditions(),resolved:false});renderInspector();renderMarks();renderLibrary();toast('已添加当前时间点标记。');
  };
  document.querySelectorAll('[data-jump-mark]').forEach(b=>b.onclick=()=>jumpMark(+b.dataset.jumpMark));
  document.querySelectorAll('[data-resolve-mark]').forEach(b=>b.onclick=()=>{const m=review.marks[+b.dataset.resolveMark];m.resolved=!m.resolved;renderInspector();renderMarks();renderLibrary();});
  document.querySelectorAll('[data-delete-mark]').forEach(b=>b.onclick=()=>{review.marks.splice(+b.dataset.deleteMark,1);renderInspector();renderMarks();renderLibrary();});
  document.querySelectorAll('[data-delete-comparison]').forEach(b=>b.onclick=()=>{review.comparisons.splice(+b.dataset.deleteComparison,1);renderInspector();});
}
function dependencyControls(){
  if(!active)return '';
  const video=ext(active.name)==='mp4'||active.file&&ext(active.file.name)==='mp4';
  return `<div class="config-section"><h2>素材关联</h2>${video?`<label>透明视频协议<select id="video-protocol" class="form-input"><option value="Video" ${!active.protocol||active.protocol==='Video'?'selected':''}>自动识别</option><option value="VAP" ${active.protocol==='VAP'?'selected':''}>VAP</option><option value="YYEVA" ${active.protocol==='YYEVA'?'selected':''}>YYEVA</option></select></label>`:''}${active.demo?'':'<button id="supplement-files" class="quiet">补充依赖</button>'}</div>`;
}
function bindRecovery(){
  $('#video-protocol')?.addEventListener('change',e=>{if(active.protocol!==e.target.value){invalidate(active,'geometry');active.protocol=e.target.value;load(active);}});
  $('#supplement-files')?.addEventListener('click',()=>{attachTarget=active;$('#file-input').click();});
}
function renderInspector(){
  const root=$('#inspector'),m=adapter?.meta;
  if(!m){root.innerHTML='<h2>检查面板</h2><p class="empty-small">导入素材或选择左侧默认示例，查看文件信息、动态资源和 API。</p>';if(active){root.insertAdjacentHTML('beforeend',dependencyControls());bindRecovery();}return;}
  if(tab==='overview'){
    root.innerHTML=`<h2>Animation overview</h2><span class="badge">${esc(m.format.toUpperCase())}</span> <span class="muted" style="font-size:10px">${adapter.native?'融合透明视频':m.format==='Spine'?'骨骼动画':'本地动画预览'}</span><div class="data-grid"><div class="metric"><label>${m.format==='Spine'?'骨架声明宽度':'画布宽度'}</label><strong>${esc(m.width||'—')}<small>px</small></strong></div><div class="metric"><label>${m.format==='Spine'?'骨架声明高度':'画布高度'}</label><strong>${esc(m.height||'—')}<small>px</small></strong></div><div class="metric"><label>动画时长</label><strong>${m.duration.toFixed(2)}<small>s</small></strong></div><div class="metric"><label>${m.format==='Spine'?'检查采样帧数':'总帧数'}</label><strong>${esc(m.frames||'—')}<small>frames</small></strong></div></div><div class="meta-list">${[['文件大小',bytes(active.file.size)],['帧率',m.fps?`${Number(m.fps.toFixed(2))} FPS`:'未知'],['帧信息来源',m.frameSource],['播放器',m.runtime],...(m.version?[['格式版本',m.version]]:[]),...(m.layers!==undefined?[['图层数量',m.layers]]:[]),...(m.videoSize?[['原视频尺寸',m.videoSize]]:[]),...(m.dimensionSource?[['尺寸来源',m.dimensionSource]]:[]),...(m.captureWidth?[['预览截图分辨率',`${m.captureWidth} × ${m.captureHeight}`]]:[]),['动态资源',`${adapter.resources.length} 项`]].map(([k,v])=>`<div class="meta-row"><span>${esc(k)}</span><b class="mono">${esc(v)}</b></div>`).join('')}</div>${adapter.markers?.length?`<div class="config-section"><h2>Markers</h2>${adapter.markers.map((mark,i)=>`<button class="quiet marker" data-index="${i}" style="font-size:10px;margin:3px">${esc(mark.cm||mark.tm)}</button>`).join('')}</div>`:''}<div class="info-block"><strong>${icon('info')}检查提示</strong><ul>${(adapter.warnings||[]).map(w=>`<li>${esc(w)}</li>`).join('')||'<li>该文件按本地时间线预览。</li>'}</ul></div><div class="file-source">${active.demo?`示例来源：${active.url?`<a href="${active.url}" target="_blank" rel="noopener">${esc(active.source)}</a>`:esc(active.source)}`:'来源：本地导入 · 未上传'}<br/>${active.demo?'<button class="quiet" id="download-sample" style="font-size:10px;padding:5px 0">下载此示例及配套文件 ↗</button>':''}</div>`;
    root.querySelectorAll('.marker').forEach(b=>b.onclick=()=>seek(adapter.markers[+b.dataset.index].tm/m.fps));
    $('#download-sample')?.addEventListener('click',downloadSample);
  }else if(tab==='resources'){
    const slots=dynamicSlots(adapter.resources);root.innerHTML=dynamicPanel(slots,getCase(),m.format)+`${adapter.grid?`<div class="config-section"><h2>Spritesheet 网格</h2><div class="grid-form">${[['columns','列数'],['rows','行数'],['count','有效帧数'],['fps','FPS']].map(([k,n])=>`<label>${n}<input id="grid-${k}" type="number" min="1" value="${adapter.grid[k]}"/></label>`).join('')}</div><button id="apply-grid" style="margin-top:10px;font-size:11px">应用网格</button><div class="grid-modes"><button data-mode="frame">动画</button><button data-mode="grid">网格</button><button data-mode="original">原图</button></div></div>`:''}${adapter.actions?`<div class="config-section"><h2>Spine 动作与皮肤</h2><label>动作<select id="spine-action" class="form-input">${adapter.actions.map(a=>`<option ${adapter.getSettings?.().action===a?'selected':''}>${esc(a)}</option>`).join('')}</select></label><label>皮肤<select id="spine-skin" class="form-input">${adapter.skins.map(a=>`<option ${adapter.getSettings?.().skin===a?'selected':''}>${esc(a)}</option>`).join('')}</select></label><p class="review-hint">追加皮肤（按列表顺序合并）</p><div class="skin-combo">${adapter.skins.filter(a=>a!==adapter.getSettings?.().skin).map(a=>`<label><input type="checkbox" data-extra-skin="${esc(a)}" ${adapter.getSettings?.().extraSkins?.includes(a)?'checked':''}/>${esc(a)}</label>`).join('')}</div><label><input type="checkbox" id="spine-debug" ${adapter.getSettings?.().debug?'checked':''}/> 显示骨骼 / 网格调试</label></div>`:''}`;
    bindDynamicPanel(slots);
    $('#apply-grid')?.addEventListener('click',async()=>{const config=Object.fromEntries(['columns','rows','count','fps'].map(k=>[k,+$('#grid-'+k).value]));try{if(busy||loading)return;const target=adapter;await setPlaying(false);if(adapter!==target||loading)return;const previous={...adapter.grid};adapter.configure(config);active.grid=config;if(JSON.stringify(previous)!==JSON.stringify(config))invalidate(active,'geometry');resetTimelineForAdapter();await seek(0);fit();syncStageSize();toast('网格已更新');}catch(e){toast(e.message);}});
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(!adapter||loading||busy)return;adapter.setMode(b.dataset.mode);fit();syncStageSize();});
    const spineChange=(fn)=>{if(busy||loading||!adapter)return;try{fn();}catch(e){toast(e.message);renderInspector();}};
    $('#spine-action')?.addEventListener('change',async e=>{
      if(busy||loading)return;const target=adapter;await setPlaying(false);if(adapter!==target||loading)return;
      try{if(target.getSettings?.().action!==e.target.value){target.setAction(e.target.value);invalidate(active,'geometry');}resetTimelineForAdapter();await seek(0);fit();syncStageSize();}catch(err){toast(err.message);renderInspector();}
    });
    $('#spine-skin')?.addEventListener('change',e=>spineChange(()=>{if(adapter.getSettings?.().skin!==e.target.value){adapter.setSkin(e.target.value);invalidate(active,'settings');}renderInspector();fit();syncStageSize();}));
    root.querySelectorAll('[data-extra-skin]').forEach(el=>el.onchange=()=>spineChange(()=>{const next=Array.from(root.querySelectorAll('[data-extra-skin]:checked'),x=>x.dataset.extraSkin);if(JSON.stringify(adapter.getSettings?.().extraSkins)!==JSON.stringify(next)){adapter.setSkins?.(next);invalidate(active,'settings');}fit();syncStageSize();}));
    $('#spine-debug')?.addEventListener('change',e=>spineChange(()=>adapter.setDebug(e.target.checked)));
  }else if(tab==='review'){
    root.innerHTML=reviewPanel(getReview(),m,(active.bundle||[active.file]).reduce((n,f)=>n+f.size,0),currentContext(),state.time,currentFrame());bindReview();
  }else {
    const r=adapter.resources[0],key=JSON.stringify(r?.id||'resourceKey');
    const code={Lottie:`// 在原始 JSON 上修改后重新载入\n// 替换图片 asset.p（使用本地 URL）\nanimation.goToAndStop(30, true);\nanimation.setSpeed(0.5);`,PAG:`const doc = pagFile.getTextData(0);\ndoc.text = '预览昵称';\npagFile.replaceText(0, doc);\npagView.setProgress(0.5);\nawait pagView.flush();`,SVGA:`player.stepToFrame(30, false);\nplayer.setImage(localImageURL, ${key});\nplayer.setText('预览昵称', ${key});`,VAP:`new Vap({\n  container, src: localVideoURL,\n  config: vapJSON, mute: true,\n  [${key}]: localValue\n});\nplayer.setTime(1.5); // 秒，近似定位`,YYEVA:`await yyEva({\n  container, videoUrl: localFile,\n  useMetaData: true,\n  useVideoDBCache: false,\n  effects: { [${key}]: { text: '昵称' } }\n});`,Spine:`// 导出版本必须匹配运行时 4.2\nstate.setAnimation(0, ${JSON.stringify(adapter.actions?.[0]||'idle')}, true);\nskeleton.setSkinByName(${JSON.stringify(adapter.skins?.[0]||'default')});`,Spritesheet:`ctx.drawImage(image,\n  column * frameWidth, row * frameHeight,\n  frameWidth, frameHeight,\n  0, 0, frameWidth, frameHeight\n);`,GIF:'// gifuct-js 解码帧及 disposal\nconst frames = decompressFrames(parseGIF(buffer), true);\n// 按每帧 delay 合成；不能以 img 直接控制逐帧',APNG:'const png = UPNG.decode(buffer);\nconst frames = UPNG.toRGBA8(png);\n// png.frames[i].delay 为每帧时长（ms）',WebP:'// 解析 RIFF / ANMF\n// 按 duration、blend、disposal 合成帧\n// 平均 FPS 不代表每帧时长相同'}[m.format]||'// 参见对应格式官方文档';
    root.innerHTML=`<h2>Runtime API</h2><p class="empty-small" style="padding:0">${esc(m.runtime)}<br/>下面为当前格式的集成参考，不执行输入代码。</p><pre class="api-code" id="api-code">${esc(code)}</pre><button id="copy-code" style="font-size:11px">${icon('copy')}复制示例</button><div class="config-section api-links"><a href="${docs[m.format]}" target="_blank" rel="noopener">查看官方 API 文档 ↗</a><p class="empty-small">支持能力受素材结构、导出选项及播放器版本影响。动态槽位绑定契约在动态资源栏生成。<br/><a target="_blank" rel="noopener" href="https://github.com/rendonglugit/MotionScope/blob/main/docs/native-dynamic-bindings.md">Android / iOS 原生接入参考 ↗</a></p></div>`;$('#copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(code);toast('API 示例已复制');}catch{toast('浏览器不允许访问剪贴板，请手动选择代码。');}};
  }
  if(tab==='overview'||tab==='resources'){root.insertAdjacentHTML('beforeend',dependencyControls());bindRecovery();}
  refreshIcons();
}
function getCase(entry=active){return entry?(entry.dynamicCase??=createDynamicCase()):createDynamicCase();}
function legacyReplacements(dc){
  const old=Object.create(null);for(const item of dc.applied.values())if(item.type==='image')old[item.id]={type:'image',requiresReselect:true};
  for(const item of dc.applied.values())if(item.type==='text')old[item.id]={type:'text',value:item.value};
  return old;
}
function dynamicFeedback(message,locked=false){
  const status=$('#dynamic-status');if(status)status.textContent=message;
  const panel=$('.dynamic-workbench');if(panel)panel.querySelectorAll('button,input,select,textarea').forEach(el=>{el.disabled=locked;});
}
async function commitDynamic(entry,next,keys=[],{keepDraft=false}={}){
  const target=adapter,dc=getCase(entry);if(!target?.replaceBatch||active!==entry||loading||busy)return false;
  await setPlaying(false);if(adapter!==target||active!==entry||loading||busy)return false;seekVersion++;busy=true;
  dynamicFeedback('正在准备资源并一次性应用…',true);
  try{
    const slots=dynamicSlots(target.resources);checkDynamicStorage(entry,{...dc,applied:next});const prepared=await prepareDynamic(next,slots);
    if(adapter!==target||active!==entry)throw new Error('素材已切换。');
    await target.seek(state.time);await target.replaceBatch(prepared);
    const invalidated=appliedChanged(dc.applied,next)?invalidate(entry,'dynamic'):0;dc.applied=next;
    for(const key of keys){if(!keepDraft)dc.draft.delete(key);dc.pending.delete(key);}
    toast(`已应用 ${next.size} 项动态替换。${invalidated?'相关验收项已重置为待检查。':''}`);return true;
  }catch(e){
    if(e.fatal&&adapter===target){disposeAdapter(adapter);urls.forEach(u=>URL.revokeObjectURL(u));urls=[];adapter=null;$('#status-note').textContent='播放器恢复失败，请重新加载原素材。';}
    toast(`动态替换失败，原状态已保留：${e.message}`);return false;
  }finally{busy=false;dynamicFeedback('图片选择后为待应用。',false);if(active===entry&&!loading){renderInspector();updateTransport();}}
}
function bindDynamicPanel(slots){
  if(!slots.length)return;
  const entry=active,caseState=getCase(entry),current=()=>active===entry&&!!adapter&&!loading;
  const rowFor=i=>document.querySelector(`[data-dyn-index="${i}"]`);
  function readOptions(el,slot){
    const values={};el.querySelectorAll('[data-option]').forEach(input=>values[input.dataset.option]=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value);
    return normalizeOptions(values,slot.type);
  }
  function stage(el,slot){
    if(!current())return;
    const old=caseState.draft.get(slot.key)||caseState.applied.get(slot.key)||caseState.pending.get(slot.key)||{};
    const options=readOptions(el,slot),item={...old,id:slot.id,type:slot.type,options};
    if(slot.type==='text')item.value=el.querySelector('[data-value]').value;
    if(slot.type==='image'&&!item.value){if(caseState.pending.has(slot.key))caseState.pending.get(slot.key).options=options;return;}
    caseState.draft.set(slot.key,item);markDraft(el);
  }
  function markDraft(el){const tag=el.querySelector('.dyn-status');tag.dataset.status='待应用';tag.textContent='待应用';el.dataset.changed='true';const summary=caseSummary(caseState,slots);$('.dyn-counters').innerHTML=`<span>${summary.applied} 已应用</span><span>${summary.draft} 待应用</span><span>${summary.pending} 待补图</span>${summary.missing.length?`<span class="dyn-warn">${summary.missing.length} 必填未替换</span>`:''}`;}
  for(const [i,slot] of slots.entries()){
    const el=rowFor(i);
    el.querySelector('[data-value]')?.addEventListener('input',()=>stage(el,slot));
    el.querySelectorAll('[data-option]').forEach(input=>input.onchange=()=>stage(el,slot));
    const updateBinding=()=>{const binding=normalizedBinding({name:el.querySelector('[data-binding]').value,required:el.querySelector('[data-required]').checked},slot.type);if(JSON.stringify(binding)!==JSON.stringify(bindingFor(caseState,slot)))invalidate(entry,'binding');caseState.bindings.set(slot.key,binding);el.dataset.search=[slot.id,slot.label,el.querySelector('[data-binding]').value].join(' ').toLowerCase();const summary=caseSummary(caseState,slots);$('.dyn-counters').innerHTML=`<span>${summary.applied} 已应用</span><span>${summary.draft} 待应用</span><span>${summary.pending} 待补图</span>${summary.missing.length?`<span class="dyn-warn">${summary.missing.length} 必填未替换</span>`:''}`;};
    el.querySelector('[data-binding]').onchange=updateBinding;el.querySelector('[data-required]').onchange=updateBinding;
    el.querySelector('[data-image]')?.addEventListener('change',async e=>{
      const file=e.target.files[0];if(!file)return;dynamicFeedback('正在读取本地图片及 SHA-256…',true);
      try{const image=await imageInput(file,caseState.pending.get(slot.key)?.image);if(!current())return;
        const draft=new Map(caseState.draft);draft.set(slot.key,{id:slot.id,type:'image',options:readOptions(el,slot),...image});checkDynamicStorage(entry,{...caseState,draft});caseState.draft=draft;renderInspector();toast('图片已准备，点击应用单槽或应用全部。');
      }catch(err){toast(err.message);}finally{e.target.value='';dynamicFeedback('图片选择后为待应用。',false);}
    });
    el.querySelector('[data-apply]').onclick=async()=>{
      if(!current())return;stage(el,slot);const item=caseState.draft.get(slot.key)||caseState.applied.get(slot.key);
      if(!item||item.type==='image'&&!item.value)return toast('请先选择图片。');
      const next=new Map(caseState.applied);next.set(slot.key,item);await commitDynamic(entry,next,[slot.key]);
    };
    el.querySelector('[data-reset]').onclick=async()=>{
      if(!current()||busy)return;
      if(!caseState.applied.has(slot.key)){caseState.draft.delete(slot.key);caseState.pending.delete(slot.key);renderInspector();return;}
      const next=new Map(caseState.applied);next.delete(slot.key);await commitDynamic(entry,next,[slot.key]);
    };
  }
  $('#apply-dynamic-all').onclick=async()=>{
    const next=new Map(caseState.applied),keys=[];
    for(const [key,item] of caseState.draft)if(item.type==='text'||item.value){next.set(key,item);keys.push(key);}
    if(!keys.length)return toast('没有待应用修改。');await commitDynamic(entry,next,keys);
  };
  $('#dynamic-preset').onchange=e=>caseState.preset=e.target.value;
  $('#apply-preset').onclick=async()=>{
    if(!current()||busy)return;const preset=caseState.preset,include=$('#include-unbound').checked,keys=[],next=new Map(caseState.applied),generated=new Map();
    const picked=slots.filter(s=>bindingFor(caseState,s).name||include);if(!picked.length)return toast('请先绑定业务字段，或勾选同时应用未绑定槽位。');
    if(picked.some(slot=>caseState.pending.has(slot.key))&&!confirm('测试预设会替换这些待补原图的验收槽位，继续？'))return;
    dynamicFeedback('正在生成本地测试样本…',true);
    try{
      for(const slot of picked){const bind=bindingFor(caseState,slot).name,old=caseState.draft.get(slot.key)||caseState.applied.get(slot.key),options=normalizeOptions(old?.options,slot.type);let item;
        if(slot.type==='text')item={id:slot.id,type:'text',value:presetText(preset,bind),options};
        else{const variant=bind==='sender.avatar'?'sender.avatar':bind==='receiver.avatar'?'receiver.avatar':'custom.image';if(!generated.has(variant))generated.set(variant,await presetImage(preset,variant));item={id:slot.id,type:'image',options,...generated.get(variant)};}
        next.set(slot.key,item);keys.push(slot.key);
      }
      if(current())await commitDynamic(entry,next,keys);
    }catch(e){toast(`预设生成失败：${e.message}`);}finally{dynamicFeedback('图片选择后为待应用。',false);}
  };
  $('#copy-bindings').onclick=async()=>{
    const contract={format:adapter.meta.format,material:entry.name,slots:slots.map(s=>({id:s.id,type:s.type,label:s.label,width:s.width,height:s.height,range:s.range||null,fit:s.fit||null,nativeId:s.nativeId??null,policy:s.policy||null,binding:bindingFor(caseState,s),options:normalizeOptions(caseState.applied.get(s.key)?.options||caseState.pending.get(s.key)?.options,s.type)})),note:'业务绑定为人工确认结果；Web 预览不替代原生 SDK 验证。'};
    const txt=JSON.stringify(contract,null,2);try{await navigator.clipboard.writeText(txt);toast('已复制动态槽位绑定契约。');}catch{download(stem(entry.name)+'.bindings.json',txt);toast('已下载动态槽位绑定契约。');}
  };
  function filter(){const q=$('#dynamic-search').value.toLowerCase(),kind=$('#dynamic-kind').value;document.querySelectorAll('.dyn-card').forEach(el=>el.hidden=!el.dataset.search.includes(q)||!(kind==='all'||kind===el.dataset.kind||kind==='changed'&&el.dataset.changed==='true'));}
  $('#dynamic-search').oninput=filter;$('#dynamic-kind').onchange=filter;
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
  const record={kind:'motionscope-config',schemaVersion:2,createdAt:new Date().toISOString(),file:{name:entry.file.name,size:entry.file.size},format:target.meta.format,settings:{...state,playing:false},grid:entry.grid?{...entry.grid}:null,adapterSettings:structuredClone(target.getSettings?.()||{}),review:structuredClone(getReview(entry)),dynamic:portableDynamic(getCase(entry),dynamicSlots(target.resources)),replacements:legacyReplacements(getCase(entry)),...(report?{metadata:structuredClone(target.meta),diagnostics:structuredClone(target.getDiagnostics?.()||null),warnings:[...(target.warnings||[])],environment:{userAgent:navigator.userAgent,devicePixelRatio:devicePixelRatio},sampleSource:entry.demo?entry.source:'本地文件',note:'报告只记录浏览器预览状态，不代表 App 真机验收通过。'}:{})};
  const name=entry.name,bundle=[...entry.bundle],file=entry.file;
  try{record.file.sha256=await hashFile(file);record.bundle=await bundleManifest(bundle,file);download(`${stem(name)}.${report?'report':'motion'}.json`,record);toast('已导出配置、素材包及动态图片哈希；待应用草稿与图片原件不会打包。');}catch(e){toast(`导出失败：${e.message}`);}
}
async function verifyRecordFiles(record,entry){
  assert(record&&[1,2].includes(record.schemaVersion),'配置版本不支持。');
  assert(await hashFile(entry.file)===record.file?.sha256,'配置与当前素材哈希不匹配，请先打开同一份素材。');
  if(record.schemaVersion===2){
    assert(Array.isArray(record.bundle)&&record.bundle.length<=500,'配置素材清单无效。');
    const expected=record.bundle.map(f=>({path:f.path,size:f.size,sha256:f.sha256})).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
    const matches=async files=>JSON.stringify(expected)===JSON.stringify(await bundleManifest(files,entry.file));
    // Old v2 reports may include the entire prior import selection. Accept only an exact legacy manifest,
    // and write the scoped package on subsequent export.
    if(!await matches(entry.bundle)){
      assert(entry.importBundle&&entry.importBundle.length===expected.length&&await matches(entry.importBundle),'配套资源哈希不匹配，请打开同一素材包。');
    }
  }
}
function syncSettingsUI(target){
  applyBackground(state.background);$('#bg-color').value=state.color;$('#stage').style.setProperty('--custom-bg',state.color);
  $('#zoom').value=state.zoom;$('#speed').value=state.speed;target.setSpeed?.(state.speed);
  $('#bounds').setAttribute('aria-pressed',state.border);$('#artboard').classList.toggle('bordered',state.border);
  $('#loop').classList.toggle('on',state.loop);$('#loop').setAttribute('aria-pressed',state.loop);syncRange();syncStageSize(target);fit();
}
async function restoreConfig(record){
  const target=adapter,entry=active;
  assert(target&&entry?.file&&!loading,'请先打开原素材，再导入检查配置。');
  assert(!record.format||record.format===target.meta.format,'配置协议或格式与当前预览不一致。');
  const playing=state.playing;
  loading=true;seekVersion++;$('#loading-text').textContent='正在验证并恢复检查配置…';$('#loading').classList.add('visible');
  const locked=document.querySelectorAll('#app > header,#app > .workspace-title,#app > .mobile-views,#app > main');
  locked.forEach(el=>el.inert=true);
  let snapshot,adapterChanged=false,replaced=false,success=false,broken=false,missing=0;
  try{
    await setPlaying(false);while(busy)await new Promise(resolve=>setTimeout(resolve,10));busy=true;
    snapshot={state:{...state},grid:entry.grid,actualGrid:target.grid?{...target.grid}:null,settings:structuredClone(target.getSettings?.()||{}),review:entry.review,dynamic:entry.dynamicCase,dynamicFormat:entry.dynamicFormat};
    await verifyRecordFiles(record,entry);
    const slots=dynamicSlots(target.resources),restored=normalizePortable(record.dynamic,slots,record.replacements);
    for(const [key,item] of restored.pending)if(item.image?.preset&&item.image.sha256){try{const img=await restorePresetImage(item.image);restored.applied.set(key,{...item,...img});restored.pending.delete(key);}catch{}}
    checkDynamicStorage(entry,restored);const prepared=await prepareDynamic(restored.applied,slots);
    // The model is kept untouched until the adapter and timeline have both completed.
    const review=record.review!==undefined?normalizeReview(record.review):normalizeReview(entry.review);if(record.review===undefined)invalidateReview(review,'geometry');
    missing=restored.pending.size;if(missing)invalidateReview(review,'dynamic');
    if(record.grid&&target.configure){adapterChanged=true;target.configure(record.grid);}
    if(target.restoreSettings){adapterChanged=true;target.restoreSettings(record.adapterSettings||{});}
    validateMeta(target.meta);
    const settings=normalizeSettings(record.settings||{},target.meta.duration);
    settings.time=Math.min(settings.time,Math.max(0,target.meta.duration-0.00001));
    if(target.replaceBatch){adapterChanged=true;replaced=true;await target.replaceBatch(prepared);}
    adapterChanged=true;await target.seek(settings.time);
    Object.assign(state,settings);entry.grid=target.grid?{...target.grid}:snapshot.grid;entry.review=review;entry.dynamicCase=restored;entry.dynamicFormat=target.meta.format;
    success=true;
  }catch(e){
    if(snapshot&&adapterChanged){
      try{
        if(snapshot.actualGrid&&target.configure)target.configure(snapshot.actualGrid);
        target.restoreSettings?.(snapshot.settings);
        if(replaced&&target.replaceBatch)await target.replaceBatch(await prepareDynamic(snapshot.dynamic?.applied||new Map(),dynamicSlots(target.resources)));
        await target.seek(snapshot.state.time);
      }catch(rollback){
        broken=true;disposeAdapter(target);adapter=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
        $('#artboard-media').replaceChildren();$('#status-note').textContent='配置恢复未完成，请重新加载原素材。';
      }
    }
    if(snapshot){Object.assign(state,snapshot.state);entry.grid=snapshot.grid;entry.review=snapshot.review;entry.dynamicCase=snapshot.dynamic;entry.dynamicFormat=snapshot.dynamicFormat;}
    throw new Error(broken?`配置恢复失败，原记录已保留，请重新加载播放器：${e.message}`:e.message);
  }finally{
    busy=false;loading=false;locked.forEach(el=>el.inert=false);$('#loading').classList.remove('visible');
    if(adapter===target){syncSettingsUI(target);if(!success&&playing)void setPlaying(true);}
    renderInspector();renderMarks();renderLibrary();updateTransport();
  }
  toast(record.schemaVersion===1?'旧版配置已恢复，仅验证主文件哈希；建议重新导出。':missing?'配置已恢复；待补图槽位需重新验收，请按 SHA-256 选择相同原图。':'配置已恢复并校验素材哈希。');
}
async function captureFrame(limit){
  const target=adapter,entry=active;if(!target||!entry||loading)return null;
  await setPlaying(false);if(adapter!==target||active!==entry||loading)return null;
  const version=seekVersion+1;const ok=await seek(state.time);if(!ok||adapter!==target||active!==entry||loading||version!==seekVersion)throw new Error('当前帧已切换，请重试。');
  const info={name:entry.name,format:target.meta.format,time:state.time,frame:currentFrame(),contextLabel:currentContext().label,...(target.meta.framing?{framing:structuredClone(target.meta.framing)}:{})};
  const size=target.displaySize?.()||target.meta;if(limit&&size.width*size.height>limit)throw new Error('对比帧像素超过当前设备预览预算。');
  busy=true;
  try{
    const canvas=await snapshotCanvas(target.snapshot(),target.meta,limit);
    if(adapter!==target||active!==entry||loading||seekVersion!==version)throw new Error('当前帧已切换，请重试。');
    return {canvas,info:{...info,width:canvas.width,height:canvas.height},entryId:entry.id};
  }finally{busy=false;}
}
async function screenshot(){
  try{const shot=await captureFrame();if(!shot)return;
    shot.canvas.toBlob(blob=>{if(!blob)return toast('当前帧无法导出。');download(`${stem(shot.info.name)}-frame-${shot.info.frame}.png`,blob,'image/png');toast((state.containerWidth||state.containerHeight)?'已导出原始动画透明帧 PNG（不包含容器裁剪与预览背景）':'已导出当前透明帧 PNG（不包含预览背景）');});
  }catch(e){toast(`截图失败：${e.message}`);}
}
async function pinFrame(){
  try{const shot=await captureFrame(narrow.matches?MAX_COMPARE_PIXELS/2:MAX_COMPARE_PIXELS);if(!shot)return;reference=shot;updateReference();toast('参考帧已固定。可切换素材或时间点进行对比。');}catch(e){toast(`固定失败：${e.message}`);}
}
function clearReference(){reference=null;updateReference();toast('参考帧已清除。');}
function canvasCaption(info,side){return `${side} · ${esc(info.name)} · F${info.frame} · ${info.time.toFixed(3)}s · ${info.width}×${info.height}`;}
async function compareFrame(){
  if(!reference)return toast('请先固定参考帧。');
  const baseline=reference;
  try{
    const current=await captureFrame(narrow.matches?MAX_COMPARE_PIXELS/2:MAX_COMPARE_PIXELS);if(!current||reference!==baseline)return;
    const reason=comparisonReason(baseline.info,current.info),equal=!reason;
    let diff=null,diffCanvas=null;
    if(equal){
      const {width,height}=baseline.canvas;
      const a=baseline.canvas.getContext('2d').getImageData(0,0,width,height),b=current.canvas.getContext('2d').getImageData(0,0,width,height);
      diffCanvas=document.createElement('canvas');diffCanvas.width=width;diffCanvas.height=height;
      const ctx=diffCanvas.getContext('2d'),image=ctx.createImageData(width,height);
      diff=frameDifference(a.data,b.data,8,image.data);ctx.putImageData(image,0,0);
    }
    const body=`<div class="compare-actions"><button data-compare-mode="side" aria-pressed="true">并排</button>${equal?'<button data-compare-mode="wipe" aria-pressed="false">滑动对比</button><button data-compare-mode="diff" aria-pressed="false">差异图</button>':''}<label>背景 <select id="compare-bg"><option value="checker">棋盘</option><option value="white">浅色</option><option value="dark">深色</option></select></label><button id="record-compare">记录到验收报告</button></div><div id="compare-content"></div><p class="compare-caption">${equal?`差异像素 ${diff.changed.toLocaleString()} / ${diff.total.toLocaleString()} (${diff.percent.toFixed(2)}%) · 超过 8/255 阈值；透明像素按预乘颜色与 Alpha 比较。`:reason==='framing'?'Spine 镜头投影不同，仅提供并排视觉对比；避免把自动镜头变化误记为像素差异。':'源捕获尺寸不同，仅提供并排视觉对比；不会缩放后假装进行像素差异检测。'}<br>仅比较当前浏览器 capture 的两张静态帧，不是双播放器同步或 App 性能指标。视频时间定位为近似值。</p>`;
    showDialog('A / B 帧对比',body);$('#dialog').dataset.kind='compare';let mode='side',bg='checker';
    function renderComparison(){
      const content=$('#compare-content');content.replaceChildren();baseline.canvas.style.clipPath='';current.canvas.style.clipPath='';
      const surface=()=>{const el=document.createElement('div');el.className='compare-surface';el.dataset.bg=bg;return el;};
      function figure(info,side,canvas){const el=document.createElement('figure');el.className='compare-figure';const cap=document.createElement('figcaption');cap.innerHTML=canvasCaption(info,side);el.append(cap);const panel=surface();panel.append(canvas);el.append(panel);return el;}
      if(mode==='side'){const grid=document.createElement('div');grid.className='compare-grid';grid.append(figure(baseline.info,'A 参考',baseline.canvas),figure(current.info,'B 当前',current.canvas));content.append(grid);}
      else if(mode==='wipe'){
        const panel=surface();panel.append(current.canvas);current.canvas.style.clipPath='inset(0 0 0 50%)';const layer=document.createElement('div');layer.className='compare-layer';layer.style.clipPath='inset(0 50% 0 0)';layer.append(baseline.canvas);panel.append(layer);content.append(panel);
        const label=document.createElement('label');label.className='compare-wipe';label.innerHTML='A <input type="range" min="0" max="100" value="50" aria-label="拖动查看参考帧与当前帧"/> B';label.querySelector('input').oninput=e=>{layer.style.clipPath=`inset(0 ${100-e.target.value}% 0 0)`;current.canvas.style.clipPath=`inset(0 0 0 ${e.target.value}%)`;};content.append(label);
      }else{const panel=surface();panel.append(diffCanvas);content.append(panel);}
    }
    renderComparison();document.querySelectorAll('[data-compare-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.compareMode;document.querySelectorAll('[data-compare-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderComparison();});
    $('#compare-bg').onchange=e=>{bg=e.target.value;document.querySelectorAll('.compare-surface').forEach(x=>x.dataset.bg=bg);};
    $('#record-compare').onclick=()=>{const entry=entries.find(e=>e.id===current.entryId);if(!entry)return toast('当前素材已移除。');const review=getReview(entry);if(review.comparisons.length>=20)return toast('对比记录最多 20 条。');review.comparisons.push({baseline:baseline.info,current:current.info,percent:diff?.percent??null,threshold:8,...(reason?{reason}:{})});$('#record-compare').disabled=true;toast('对比数据已加入当前素材报告（不包含图片）。');if(active===entry&&tab==='review')renderInspector();};
  }catch(e){toast(`对比失败：${e.message}`);}
}

function applyBackground(bg){
  if(bg==='scene'&&!sceneURL)bg='checker';
  state.background=bg;$('#stage').dataset.bg=bg;$('#stage-mode').textContent=({checker:'透明背景',white:'白色背景',dark:'深色背景',custom:'自定义背景',scene:'场景截图',room:'语聊房 · 模拟',live:'直播间 · 模拟'})[bg];
  const mock=['room','live'].includes(bg),customScene=bg==='scene'&&!!sceneURL,inScene=state.stageMode==='phone'&&(mock||customScene);
  if(inScene)lastPhoneBg=bg;
  if(mock&&state.device==='none'){state.device='iphone8';state.canvasWidth=750;state.canvasHeight=1334;autoDevice=true;}
  else if(!mock&&!customScene&&autoDevice&&state.stageMode==='inspect'){state.device='none';state.canvasWidth=null;state.canvasHeight=null;autoDevice=false;}
  $('#scene-mock').hidden=!inScene;
  if(inScene&&mock)$('#scene-mock').innerHTML=sceneMockup(bg);
  else if(inScene&&customScene)$('#scene-mock').innerHTML=`<img src="${sceneURL}" alt="" draggable="false"/>`;
  else $('#scene-mock').replaceChildren();
  $('#scene-preset').value=mock?bg:'';
  document.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('selected',b.dataset.bg===bg));fit();
}

function showDialog(title,body){$('#dialog').dataset.kind='';$('#dialog-title').textContent=title;$('#dialog-body').innerHTML=body;if(!$('#dialog').open)$('#dialog').showModal();refreshIcons();}
function capabilities(){showDialog('格式支持与能力边界',`<p>所有播放器随站点部署，导入文件在浏览器内处理。格式支持不代表全部版本、全部导出特性均兼容。</p><table><thead><tr><th>格式</th><th>默认示例</th><th>时间定位</th><th>特有能力 / 边界</th></tr></thead><tbody>${[['Lottie','原创礼盒','逐帧','图片 / 文字替换；不执行 AE 表达式'],['PAG','官方标志','按文件帧率','WASM、文本 / 图片替换；依赖本机字体'],['SVGA','官方玫瑰','逐帧','图片 key 替换及叠加文字；音频不播放'],['VAP','官方融合礼物','视频近似定位','MP4 内嵌 vapc / 配套 JSON；动态 tag 注入，默认静音'],['YYEVA','官方动态融合','视频近似定位','MP4 内嵌元数据；文字 / 图片注入'],['Spine','原创吉祥物','30 FPS 采样','4.2 JSON / skel + atlas + 纹理；动作 / 皮肤 / 调试'],['Spritesheet','原创闪光','按配置逐帧','规则网格、行列、帧数、FPS、原图 / 网格'],['APNG','原创星环','逐帧','按实际帧时长合成，平均 FPS'],['WebP','原创星环','逐帧','ANMF 帧解析与 blend / disposal'],['GIF','原创星环','逐帧','gifuct-js 解码与 disposal 合成']].map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p>单文件最大 100 MB，单次导入最多 500 个文件 / 250 MB；会话最多 1500 文件 / 500 MB。单张静态图片 16MP / 8192px，动态图片及图集另有预算；动图解码像素预算约 240 MB。网页结果只用于浏览器验收，不能替代 App 真机测试。</p><p>Spine Runtime 使用独立许可：<a href="https://esotericsoftware.com/spine-runtimes-license" target="_blank" rel="noopener">Spine Runtimes License</a>。默认文件来源见素材信息和项目 THIRD_PARTY_NOTICES.md。</p>`);}
function guide(){showDialog('从素材到验收，只需四步',`<h3>01 · 导入原始素材</h3><p>拖入文件，或点击导入。Lottie 图片、Spine atlas 与纹理、VAP 支持 MP4 内嵌 vapc 或配套 JSON。ZIP 和 dotLottie 自动解包，每个素材按实际依赖关联；缺少文件可使用「补充依赖」。左侧每种格式都有可下载示例。</p><h3>02 · 检查每一帧</h3><p>Space 播放 / 暂停，← → 逐帧。支持多背景、缩放、边界和 A–B 区间。输入帧索引可精确跳转；Shift+←/→ 跳 10 帧，I/O 设置 A/B 候选点。视频定位是近似定位；Spine 时间线为 30 FPS 检查采样。</p><h3>03 · 检查动态资源</h3><p>在右侧「动态资源」替换文字和图片，或配置雪碧图、Spine 动作与皮肤。未识别可替换字段时会明确提示；重置按钮恢复原文件。</p><h3>04 · 交接给同事</h3><p>固定参考帧后可与另一版本或时间点并排、滑动或查看同尺寸像素差异。右侧验收页可记录时间点问题、项目规则和手动检查状态。导出报告记录主文件及配套素材 SHA-256、元信息、播放器版本、验收记录和预览设置。配置会包含输入的文字，但不包含素材、替换图片或背景截图。通过其他渠道发送素材后，同事可先导入相同素材再恢复配置，或同时导入能唯一匹配的素材和报告。无效报告不会覆盖现有验收；替换内容发生变化时，相关验收项需重新检查。</p><button id="restore-config">${icon('upload')}导入检查配置</button> <button id="guide-capabilities">格式支持与能力边界</button><h3>隐私与网络</h3><p>没有账号、云端素材库或服务器。站点加载及内置示例来自当前站点；本地素材不会自动上传。Lottie 远程图片不自动请求，请一并导入本地依赖；外部字体使用系统字体。关闭页面后导入素材不保留。</p>`);$('#restore-config').onclick=()=>{$('#dialog').close();$('#config-input').click();};$('#guide-capabilities').onclick=capabilities;}

for(const id of ['upload-main','add-files'])$('#'+id).onclick=()=>{attachTarget=null;$('#file-input').click();};$('#upload-folder').onclick=()=>{attachTarget=null;$('#folder-input').click();};$('#file-input').onchange=e=>importFiles(e.target.files);$('#file-input').addEventListener('cancel',()=>{attachTarget=null;});$('#folder-input').onchange=e=>importFiles(e.target.files);$('#search').oninput=renderLibrary;$('#file-list').onclick=e=>{if(importing||loading)return toast('请等待当前素材操作完成。');const remove=e.target.closest('[data-remove]');if(remove)return removeEntry(remove.dataset.remove);const b=e.target.closest('[data-id]');if(b){setView('preview');load(entries.find(x=>x.id===b.dataset.id));}};
document.querySelectorAll('[data-library]').forEach(b=>b.onclick=()=>{libraryMode=b.dataset.library;renderLibrary();});document.querySelectorAll('.mobile-views [data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('#theme-choice').onchange=e=>{theme=e.target.value;try{localStorage.setItem('motionscope.theme',theme);}catch{}applyTheme();};systemTheme.addEventListener?.('change',applyTheme);narrow.addEventListener?.('change',()=>{updateReference();requestAnimationFrame(fit);});
$('#play').onclick=()=>{if(loading||busy||!adapter)return;const end=state.rangeEnd??adapter.meta.duration;if(state.time>=end-.05&&!state.playing)seek(state.rangeStart,false).then(ok=>{if(ok)setPlaying(true);});else setPlaying(!state.playing);};$('#first').onclick=()=>seek(0);$('#last').onclick=()=>{if(adapter)seek(adapter.frameTime?adapter.frameTime(adapter.meta.frames-1):(adapter.meta.frames-1)/adapter.meta.fps);};$('#previous').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#timeline').oninput=e=>seek(+e.target.value/1000*adapter.meta.duration);$('#speed').onchange=e=>{state.speed=+e.target.value;adapter?.setSpeed?.(state.speed);};$('#loop').onclick=()=>{state.loop=!state.loop;$('#loop').classList.toggle('on',state.loop);$('#loop').setAttribute('aria-pressed',state.loop);};$('#reset').onclick=()=>{if(!active||busy||loading)return;const dc=getCase();if(dc.applied.size||dc.draft.size||dc.pending.size){if(!confirm('恢复原素材会清除已应用和待应用的动态替换，继续？'))return;if(dc.applied.size||dc.pending.size)invalidate(active,'dynamic');dc.applied.clear();dc.draft.clear();dc.pending.clear();}load(active);};$('#screenshot').onclick=screenshot;$('#pin-frame').onclick=pinFrame;$('#pin-bar').onclick=pinFrame;$('#compare-frame').onclick=compareFrame;$('#compare-bar').onclick=compareFrame;$('#clear-reference').onclick=clearReference;$('#mark-frame').onclick=openMark;$('#frame-jump').onchange=e=>{if(!adapter)return;const i=+e.target.value;if(!Number.isInteger(i)||i<0||i>=adapter.meta.frames){toast('帧索引超出范围。');e.target.value=String(currentFrame());return;}seek(adapter.frameTime?adapter.frameTime(i):i/adapter.meta.fps);};$('#frame-jump').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};$('#fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('#preview').requestFullscreen().catch(e=>toast(e.message));};
document.querySelectorAll('[data-stage-mode]').forEach(b=>b.onclick=()=>setStageMode(b.dataset.stageMode));
document.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>applyBackground(b.dataset.bg));$('#bg-color').oninput=e=>{state.color=e.target.value;$('#stage').style.setProperty('--custom-bg',state.color);applyBackground('custom');};let sceneURL,sceneImageSize=null;$('#scene-preset').onchange=e=>applyBackground(e.target.value||'checker');$('#scene-bg').onclick=()=>$('#scene-input').click();$('#scene-input').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{assert(file.size<=20*1024*1024,'场景截图最大 20 MB。');await assertRasterBlob(file);const nextURL=URL.createObjectURL(file);const img=await imageFrom(nextURL).catch(err=>{URL.revokeObjectURL(nextURL);throw err;});if(sceneURL)URL.revokeObjectURL(sceneURL);sceneURL=nextURL;sceneImageSize={width:img.naturalWidth,height:img.naturalHeight};state.stageMode='phone';state.device='custom';state.canvasWidth=img.naturalWidth;state.canvasHeight=img.naturalHeight;autoDevice=true;lastPhoneBg='scene';applyBackground('scene');invalidate(active,'scene');if(tab==='review')renderInspector();}catch(err){toast(err.message);}finally{e.target.value='';}};$('#device-model').onchange=e=>{const id=e.target.value;autoDevice=false;if(id==='none'){state.device='none';state.canvasWidth=null;state.canvasHeight=null;}else if(Object.hasOwn(DEVICE_PRESETS,id)){state.device=id;state.canvasWidth=DEVICE_PRESETS[id].width;state.canvasHeight=DEVICE_PRESETS[id].height;}else if(id==='custom'&&sceneImageSize){state.device='custom';state.canvasWidth=sceneImageSize.width;state.canvasHeight=sceneImageSize.height;}fit();};$('#focus-player').onclick=()=>{if(!adapter||state.stageMode!=='phone')return;focusPlayer=!focusPlayer;fit();};$('#zoom').onchange=e=>{focusPlayer=false;state.zoom=e.target.value;fit();};$('#stage').addEventListener('wheel',e=>{if(!adapter||!(e.ctrlKey||e.metaKey))return;e.preventDefault();focusPlayer=false;const levels=['0.5','1','1.5','2'];let idx=levels.indexOf(state.zoom);if(idx===-1){const cur=Number($('#artboard').dataset.scale)||1;idx=levels.reduce((best,v,i)=>Math.abs(+v-cur)<Math.abs(+levels[best]-cur)?i:best,0);}const next=Math.max(0,Math.min(levels.length-1,idx+(e.deltaY<0?1:-1)));state.zoom=levels[next];$('#zoom').value=state.zoom;fit();},{passive:false});$('#bounds').onclick=()=>{state.border=!state.border;$('#bounds').setAttribute('aria-pressed',state.border);$('#artboard').classList.toggle('bordered',state.border);fit();};
const stageDrawers=[['#container-toggle','#container-settings'],['#range-toggle','#range-settings']];
function toggleStageDrawer(toggleSel,forceOpen=false){
  for(const [btnSel,panelSel] of stageDrawers){
    const panel=$(panelSel),btn=$(btnSel),open=btnSel===toggleSel?(forceOpen||panel.hidden):false;
    panel.hidden=!open;panel.style.display=open?'flex':'none';btn.setAttribute('aria-expanded',String(open));
  }
}
{const art=$('#artboard');let drag=null;art.addEventListener('pointerdown',e=>{if(!adapter||!state.canvasWidth||!state.canvasHeight||e.button!==0||e.target.closest('[data-resize]'))return;const size=adapter.displaySize?.()||adapter.meta,cw=state.containerWidth||size.width||512,ch=state.containerHeight||size.height||512;const sx=state.containerX??Math.round((state.canvasWidth-cw)/2),sy=state.containerY??Math.round((state.canvasHeight-ch)/2);drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx,sy,scale:Math.max(0.05,Number(art.dataset.scale)||1)};art.setPointerCapture(e.pointerId);art.classList.add('dragging');});art.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;state.containerX=Math.max(-8192,Math.min(8192,Math.round(drag.sx+(e.clientX-drag.x)/drag.scale)));state.containerY=Math.max(-8192,Math.min(8192,Math.round(drag.sy+(e.clientY-drag.y)/drag.scale)));fit();});const endDrag=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null;art.classList.remove('dragging');try{art.releasePointerCapture(e.pointerId);}catch{}};art.addEventListener('pointerup',endDrag);art.addEventListener('pointercancel',endDrag);}
$('#container-toggle').onclick=()=>toggleStageDrawer('#container-toggle');
$('#container-fit').onchange=e=>{state.containerFit=e.target.value;fit();};
const applyContainerPos=()=>{const x=Math.round(+$('#container-x').value),y=Math.round(+$('#container-y').value);if(!Number.isInteger(x)||!Number.isInteger(y)||x<-8192||x>8192||y<-8192||y>8192)return toast('容器坐标需为 -8192–8192 的整数。');state.containerX=x;state.containerY=y;fit();};
$('#container-x').onchange=applyContainerPos;$('#container-y').onchange=applyContainerPos;
const applyContainerInputs=()=>{const w=Math.round(+$('#container-w').value),h=Math.round(+$('#container-h').value);if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192)return toast('容器尺寸需为 1–8192 的整数。');state.containerWidth=w;state.containerHeight=h;fit();};
$('#container-w').onchange=applyContainerInputs;$('#container-h').onchange=applyContainerInputs;
$('#container-align').onchange=e=>{
  const mode=e.target.value;e.target.value='';
  if(!adapter||!mode||!state.canvasWidth||!state.canvasHeight)return;
  const size=adapter.displaySize?.()||adapter.meta,cw=state.containerWidth||size.width||512,ch=state.containerHeight||size.height||512;
  const bw=state.canvasWidth,bh=state.canvasHeight;
  if(mode==='center'){state.containerX=null;state.containerY=null;}
  else if(mode==='fill'){state.containerX=0;state.containerY=0;state.containerWidth=bw;state.containerHeight=bh;}
  else if(mode==='top-banner'){state.containerX=Math.round((bw-cw)/2);state.containerY=Math.round(bh*0.14);}
  else if(mode==='bottom-gift'){state.containerX=Math.round((bw-cw)/2);state.containerY=Math.round(bh*0.85-ch);}
  else if(mode==='host-seat'){state.containerX=Math.round(bw*0.5-cw/2);state.containerY=Math.round(bh*(135/640)-ch/2);}
  else if(mode==='seat-1'){state.containerX=Math.round(bw*(58/360)-cw/2);state.containerY=Math.round(bh*(205/640)-ch/2);}
  fit();
};
$('#container-reset').onclick=()=>{state.containerX=null;state.containerY=null;state.containerWidth=null;state.containerHeight=null;state.containerFit='contain';fit();};
$('#container-preset').onchange=e=>{
  if(!adapter)return;const val=e.target.value;if(!val)return;
  if(val==='match'){state.containerWidth=null;state.containerHeight=null;fit();return;}
  const size=adapter.displaySize?.()||adapter.meta;
  const boardW=state.canvasWidth||size.width||750,boardH=state.canvasHeight||size.height||1334;
  const map={'fill-canvas':[boardW,boardH,0,0],'9:19.5':[boardW,Math.round(boardW*19.5/9)],'9:16':[boardW,Math.round(boardW*16/9)],'16:9':[boardW,Math.round(boardW*9/16)],'1:1':[boardW,boardW]};
  const [cw,ch,px,py]=map[val]||[boardW,boardW];
  state.containerWidth=Math.min(8192,Math.max(1,cw));state.containerHeight=Math.min(8192,Math.max(1,ch));
  if(px!==undefined){state.containerX=px;state.containerY=py;}else{state.containerX=null;state.containerY=null;}
  fit();
};
{const art=$('#artboard');let resize=null;
  art.querySelectorAll('[data-resize]').forEach(handle=>{
    handle.addEventListener('pointerdown',e=>{
      if(!adapter||e.button!==0)return;e.stopPropagation();
      const size=adapter.displaySize?.()||adapter.meta,cw=state.containerWidth||size.width||512,ch=state.containerHeight||size.height||512;
      const hasCanvas=Number.isFinite(state.canvasWidth)&&state.canvasWidth>0&&Number.isFinite(state.canvasHeight)&&state.canvasHeight>0;
      const cx=hasCanvas?(state.containerX??Math.round((state.canvasWidth-cw)/2)):0,cy=hasCanvas?(state.containerY??Math.round((state.canvasHeight-ch)/2)):0;
      resize={id:e.pointerId,dir:handle.dataset.resize,x:e.clientX,y:e.clientY,w:cw,h:ch,cx,cy,hasCanvas,scale:Math.max(0.05,Number(art.dataset.scale)||1)};
      handle.setPointerCapture(e.pointerId);art.classList.add('dragging');
    });
    handle.addEventListener('pointermove',e=>{
      if(!resize||e.pointerId!==resize.id)return;
      const dx=Math.round((e.clientX-resize.x)/resize.scale),dy=Math.round((e.clientY-resize.y)/resize.scale),d=resize.dir;
      let nw=resize.w,nh=resize.h,nx=resize.cx,ny=resize.cy;
      if(resize.hasCanvas){
        if(d.includes('e'))nw=Math.max(16,resize.w+dx);
        if(d.includes('w')){nw=Math.max(16,resize.w-dx);nx=resize.cx+(resize.w-nw);}
        if(d.includes('s'))nh=Math.max(16,resize.h+dy);
        if(d.includes('n')){nh=Math.max(16,resize.h-dy);ny=resize.cy+(resize.h-nh);}
        state.containerX=Math.max(-8192,Math.min(8192,nx));state.containerY=Math.max(-8192,Math.min(8192,ny));
      }else{
        if(d.includes('e'))nw+=dx*2;if(d.includes('w'))nw-=dx*2;
        if(d.includes('s'))nh+=dy*2;if(d.includes('n'))nh-=dy*2;
      }
      state.containerWidth=Math.min(8192,Math.max(16,Math.round(nw)));
      state.containerHeight=Math.min(8192,Math.max(16,Math.round(nh)));
      fit();
    });
    const endResize=e=>{if(!resize||e.pointerId!==resize.id)return;resize=null;art.classList.remove('dragging');try{handle.releasePointerCapture(e.pointerId);}catch{}};
    handle.addEventListener('pointerup',endResize);handle.addEventListener('pointercancel',endResize);
    handle.addEventListener('dblclick',e=>{e.stopPropagation();state.containerWidth=null;state.containerHeight=null;state.containerX=null;state.containerY=null;fit();});
  });
}
function revealRange(){toggleStageDrawer('#range-toggle',true);}
function setRangePoint(which){if(!adapter)return;revealRange();const duration=adapter.meta.duration;const t=state.time;if(which==='a'){if(t>=+( $('#range-b').value))$('#range-b').value=String(duration);$('#range-a').value=String(t);}else {if(t<=+$('#range-a').value)return toast('终点必须大于起点。');$('#range-b').value=String(Math.min(duration,t));}}
$('#range-toggle').onclick=()=>toggleStageDrawer('#range-toggle');$('#set-range-a').onclick=()=>setRangePoint('a');$('#set-range-b').onclick=()=>setRangePoint('b');$('#apply-range').onclick=()=>{const a=+$('#range-a').value,b=+$('#range-b').value;if(!adapter||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>adapter.meta.duration+1e-8)return toast('区间需满足 0 ≤ 起点 < 终点 ≤ 动画时长。');state.rangeStart=a;state.rangeEnd=Math.min(b,adapter.meta.duration);syncRange();seek(a);toast('A–B 区间已应用');};$('#clear-range').onclick=()=>{state.rangeStart=0;state.rangeEnd=null;syncRange();toast('已恢复完整时间线');};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));$('#export-top').onclick=()=>exportRecord(true);$('#export-config').onclick=()=>exportRecord(false);$('#restore-config-direct').onclick=()=>$('#config-input').click();$('#nav-capabilities').onclick=capabilities;$('#nav-guide').onclick=guide;$('#nav-workbench').onclick=()=>{setView('preview');window.scrollTo({top:0,behavior:'smooth'});};$('#dialog-close').onclick=()=>$('#dialog').close();$('#dialog').addEventListener('close',()=>{if($('#dialog').dataset.kind==='compare'){$('#dialog-body').replaceChildren();$('#dialog').dataset.kind='';if(reference)reference.canvas.style.clipPath='';}});$('#dialog').onclick=e=>{if(e.target===$('#dialog'))$('#dialog').close();};$('#config-input').onchange=async e=>{try{await restoreConfig(JSON.parse(await e.target.files[0].text()));}catch(err){toast(err.message);}e.target.value='';};
let dragDepth=0;window.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();dragDepth++;$('#drop-overlay').classList.add('visible');}});window.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;$('#drop-overlay').classList.remove('visible');}});window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>{e.preventDefault();dragDepth=0;$('#drop-overlay').classList.remove('visible');attachTarget=null;importFiles(e.dataTransfer.files);});
window.addEventListener('keydown',e=>{if($('#dialog').open)return;if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='o'){e.preventDefault();attachTarget=null;$('#file-input').click();return;}if(/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.code==='Space'){e.preventDefault();if(!loading&&!busy)setPlaying(!state.playing);}else if(e.key==='ArrowLeft'){e.preventDefault();step(e.shiftKey?-10:-1);}else if(e.key==='ArrowRight'){e.preventDefault();step(e.shiftKey?10:1);}else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&['i','o'].includes(e.key.toLowerCase())){e.preventDefault();setRangePoint(e.key.toLowerCase()==='i'?'a':'b');}});new ResizeObserver(fit).observe($('#stage-center'));window.addEventListener('beforeunload',()=>{disposeAdapter(adapter);urls.forEach(u=>URL.revokeObjectURL(u));if(sceneURL)URL.revokeObjectURL(sceneURL);});
applyTheme();setView('preview');renderLibrary();refreshIcons();load(samples[0]);requestAnimationFrame(tick);
