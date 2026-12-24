// Review data stays in the browser; reports carry text/metadata, never frame bitmaps.
export const CHECKS=[
  ['spec','交付规格符合需求'],['alpha','透明边缘与背景融合'],['loop','首尾衔接 / 循环表现'],
  ['dynamic','文字、头像等动态资源'],['scene','目标场景遮挡与比例'],['device','Android / iOS 真机验证']
];
export const CHECK_STATUS={pending:'待检查',pass:'通过',fail:'需修改',na:'不适用'};
export const SEVERITY={info:'备注',minor:'一般问题',major:'阻塞问题'};
export const BUDGET_FIELDS=[['maxMB','包体积上限','MB',.01,250],['maxWidth','画布宽度上限','px',1,8192],['maxHeight','画布高度上限','px',1,8192],['maxDuration','时长上限','s',.01,86400],['minFPS','帧率下限','fps',.01,240]];
const owns=(o,k)=>Object.hasOwn(o,k);
const safeText=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export function normalizeReview(input={}){
  const src=input&&typeof input==='object'?input:{},checks={},budget={};
  for(const [id] of CHECKS){const v=src.checks?.[id];checks[id]=typeof v==='string'&&owns(CHECK_STATUS,v)?v:'pending';}
  for(const [id,, ,min,max] of BUDGET_FIELDS){const v=src.budget?.[id];if(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max)budget[id]=v;}
  const marks=[];
  for(const m of Array.isArray(src.marks)?src.marks.slice(0,100):[]){
    if(!m||!Number.isFinite(m.time)||m.time<0||m.time>86400||!Number.isInteger(m.frame)||m.frame<0||m.frame>1000000)continue;
    const note=safeText(m.note,500).trim(),context=safeText(m.context,1000);if(!note||!context)continue;
    marks.push({time:m.time,frame:m.frame,context,contextLabel:safeText(m.contextLabel,200),note,severity:typeof m.severity==='string'&&owns(SEVERITY,m.severity)?m.severity:'info',resolved:m.resolved===true,conditions:safeText(m.conditions,200)});
  }
  const comparisons=[];
  function frameInfo(v){
    if(!v||!Number.isFinite(v.time)||v.time<0||v.time>86400||!Number.isInteger(v.frame)||v.frame<0||!Number.isInteger(v.width)||!Number.isInteger(v.height)||v.width<1||v.height<1||v.width>8192||v.height>8192)return null;
    return {name:safeText(v.name,240),format:safeText(v.format,30),time:v.time,frame:v.frame,width:v.width,height:v.height,contextLabel:safeText(v.contextLabel,200),...(v.framing&&validFraming(v.framing)?{framing:{x:v.framing.x,y:v.framing.y,extent:v.framing.extent}}:{})};
  }
  for(const c of Array.isArray(src.comparisons)?src.comparisons.slice(0,20):[]){
    const baseline=frameInfo(c?.baseline),current=frameInfo(c?.current);
    if(baseline&&current){const reason=comparisonReason(baseline,current);comparisons.push({baseline,current,percent:!reason&&Number.isFinite(c.percent)&&c.percent>=0&&c.percent<=100?c.percent:null,threshold:8,...(reason?{reason}:{})});}
  }
  return {checks,budget,marks,comparisons};
}
export function reviewSummary(review){
  const counts={pending:0,pass:0,fail:0,na:0};
  for(const [id] of CHECKS)counts[owns(counts,review.checks?.[id])?review.checks[id]:'pending']++;
  return {...counts,unresolved:review.marks.filter(m=>!m.resolved&&m.severity!=='info').length};
}
export function evaluateBudget(budget,meta,bundleBytes){
  const values={maxMB:bundleBytes/(1024*1024),maxWidth:meta.width,maxHeight:meta.height,maxDuration:meta.duration,minFPS:meta.fps};
  return BUDGET_FIELDS.filter(([id])=>owns(budget,id)).map(([id,label,unit])=>({id,label,unit,actual:values[id],limit:budget[id],pass:id==='minFPS'?values[id]>=budget[id]:values[id]<=budget[id]}));
}
export function reviewContext(meta,settings={},grid=null){
  // Action/grid distinguish timelines. Skin, view and debug are recorded as conditions instead.
  const key=JSON.stringify([meta.format,meta.frames,Number(meta.duration.toFixed(3)),Number(meta.fps.toFixed(6)),settings.action||'',grid?[grid.columns,grid.rows,grid.count,grid.fps]:null]);
  return {key,label:[meta.format,settings.action,grid?`${grid.columns}×${grid.rows} / ${grid.count} 帧`:null].filter(Boolean).join(' · ')};
}
export function frameDifference(a,b,threshold=8,output){
  if(a.length!==b.length||a.length%4)throw new Error('图片大小不一致。');
  if(output&&output.length!==a.length)throw new Error('差异图大小无效。');
  let changed=0;
  for(let i=0;i<a.length;i+=4){
    const aa=a[i+3],ab=b[i+3];
    const delta=Math.max(Math.abs(aa-ab),Math.abs(a[i]*aa-b[i]*ab)/255,Math.abs(a[i+1]*aa-b[i+1]*ab)/255,Math.abs(a[i+2]*aa-b[i+2]*ab)/255);
    const different=delta>threshold;
    if(different)changed++;
    if(output){output[i]=different?255:0;output[i+1]=different?50:0;output[i+2]=different?130:0;output[i+3]=different?230:0;}
  }
  const total=a.length/4;
  return {changed,total,percent:total?changed/total*100:0,threshold};
}
// Plain-text Markdown for handoff to a chat or issue; user notes remain literal.
const mdText=v=>String(v??'').replace(/[\r\n]+/g,' ').replace(/[\\`*_{}\[\]()#+\-!.<>|]/g,'\\$&');
export function reviewMarkdown(name,meta,bundleBytes,review){
  const lines=[`# MotionScope 验收摘要 · ${mdText(name)}`,`- 格式：${mdText(meta.format)} · ${meta.width}×${meta.height} · ${meta.duration.toFixed(3)}s · ${meta.frames} 帧 · ${meta.fps.toFixed(2)} FPS（${mdText(meta.frameSource)}）`,`- 素材包：${(bundleBytes/1048576).toFixed(2)} MB`,'','## 手动检查'];
  for(const [id,label] of CHECKS)lines.push(`- ${label}：${CHECK_STATUS[review.checks[id]]||'待检查'}`);
  lines.push('','## 项目规格');
  const rules=evaluateBudget(review.budget,meta,bundleBytes);
  if(!rules.length)lines.push('- 未设置规格规则');
  for(const r of rules)lines.push(`- ${r.pass?'✓':'!'} ${r.label}：${Number(r.actual.toFixed(2))} / ${r.limit} ${r.unit}`);
  lines.push('','## 时间点标记');
  if(!review.marks.length)lines.push('- 暂无');
  for(const m of [...review.marks].sort((a,b)=>a.time-b.time))lines.push(`- ${m.time.toFixed(3)}s / F${m.frame} · ${SEVERITY[m.severity]} · ${m.resolved?'已解决':'未解决'} · ${mdText(m.contextLabel)} · ${mdText(m.note)}${m.conditions?'（'+mdText(m.conditions)+'）':''}`);
  lines.push('','## 帧对比');
  if(!review.comparisons.length)lines.push('- 暂无');
  for(const c of review.comparisons)lines.push(`- ${mdText(c.baseline.name)} F${c.baseline.frame} (${c.baseline.time.toFixed(3)}s) → ${mdText(c.current.name)} F${c.current.frame} (${c.current.time.toFixed(3)}s)：${c.percent===null?(c.reason==='framing'?'镜头投影不同，仅视觉对比':'尺寸不同或无法等比比较，仅视觉对比'):c.percent.toFixed(2)+'% 像素差异（阈值 8/255）'}`);
  lines.push('','浏览器检查记录，不代表 Android / iOS 真机验收通过；视频定位为近似值。请配合同版本素材和 JSON 检查报告交接。');
  return lines.join('\n');
}

// A pass/fail result is evidence for a particular revision, never a permanent property.
const INVALIDATION={
  dynamic:['alpha','loop','dynamic','scene','device'],
  binding:['dynamic','device'],
  geometry:['spec','alpha','loop','dynamic','scene','device'],
  settings:['alpha','loop','dynamic','scene','device'],
  scene:['alpha','scene','device'],
  sceneGeometry:['scene','device'],
  budget:['spec','device'],
};
export function invalidateReview(review,reason){
  if(!review)return 0;
  const fields=INVALIDATION[reason]||INVALIDATION.geometry;let changed=0;
  for(const id of fields)if(review.checks[id]!=='pending'){review.checks[id]='pending';changed++;}
  return changed;
}
export function hasReviewEdits(review){
  return !!review&&(review.marks.length>0||review.comparisons.length>0||Object.values(review.checks).some(v=>v!=='pending')||Object.keys(review.budget).length>0);
}

function validFraming(f){return f&&[f.x,f.y,f.extent].every(Number.isFinite)&&f.extent>0;}
export function comparisonReason(a,b){
  if(a.width!==b.width||a.height!==b.height)return 'size';
  if(a.format==='Spine'||b.format==='Spine'){
    if(a.format!==b.format||!validFraming(a.framing)||!validFraming(b.framing))return 'framing';
    if(['x','y','extent'].some(k=>Math.abs(a.framing[k]-b.framing[k])>1e-6*Math.max(1,Math.abs(a.framing[k]),Math.abs(b.framing[k]))))return 'framing';
  }
  return null;
}
