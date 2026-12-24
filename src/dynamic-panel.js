import {escapeHTML as esc,bytes} from './core.js';
import {TEXT_BINDINGS,IMAGE_BINDINGS,PRESETS,bindingFor,caseSummary,normalizeOptions} from './dynamic.js';
const opts=(items,current)=>items.map(([id,label])=>`<option value="${esc(id)}" ${id===current?'selected':''}>${esc(label)}</option>`).join('');
const field=(name,label,items,value)=>`<label>${label}<select data-option="${name}">${opts(items,value)}</select></label>`;
export function dynamicPanel(slots,state,format){
  const summary=caseSummary(state,slots);
  return `<div class="dynamic-workbench"><h2>动态槽位 · ${slots.length}</h2><p class="review-hint">先输入文案或选择图片，再应用替换。高级设置可确认业务字段、字体与图片适配。</p>
  <div class="dyn-counters"><span>${summary.applied} 已应用</span><span>${summary.draft} 待应用</span><span>${summary.pending} 待补图</span>${summary.missing.length?`<span class="dyn-warn">${summary.missing.length} 必填未替换</span>`:''}</div>
  ${slots.length?`<div class="dyn-controls"><div class="dyn-preset"><label>批量测试场景<select id="dynamic-preset">${opts(PRESETS,state.preset)}</select></label><button id="apply-preset" class="primary">应用测试数据</button></div><label class="dyn-inline"><input id="include-unbound" type="checkbox"/> 同时应用未绑定槽位</label><p class="review-hint">预设仅使用本地测试数据，不涉及真实用户。</p>
  <div class="dyn-actions"><button id="apply-dynamic-all" class="primary">应用全部待修改</button><button id="copy-bindings" class="quiet">复制绑定契约</button></div><div id="dynamic-status" role="status" class="review-hint">修改先进入草稿，应用后才改变预览。不会改写素材原件。</div>
  <div class="dyn-filter"><input id="dynamic-search" placeholder="搜索 key / 图层 / 绑定" aria-label="搜索动态槽位"/><select id="dynamic-kind" aria-label="槽位类型"><option value="all">全部</option><option value="text">文字</option><option value="image">图片</option><option value="changed">已修改 / 待补</option></select></div></div>
  ${slots.map((s,i)=>{
    const applied=state.applied.get(s.key),draft=state.draft.get(s.key),pending=state.pending.get(s.key),item=draft||applied||pending,options=normalizeOptions(item?.options,s.type),binding=bindingFor(state,s);
    const status=draft?'待应用':applied?'已应用':pending?'待补图':'默认预览';
    const text=s.type==='text',val=text?(item?.value??s.value??''):'';
    return `<article class="dyn-card" data-dyn-index="${i}" data-kind="${s.type}" data-changed="${!!item}" data-search="${esc([s.id,s.label,binding.name].join(' ').toLowerCase())}">
    <div class="dyn-card-title"><strong>${text?'T':'▧'} · ${esc(s.label)}</strong><span class="dyn-status" data-status="${status}">${status}</span></div>
    <code class="dyn-key" title="${esc(s.id)}">key: ${esc(s.id)}</code><p class="dyn-contract">${s.width&&s.height?`${s.width}×${s.height} px`:'尺寸未声明'} · ${esc(s.range||'可见范围未知')}${s.fit?' · '+esc(s.fit):''}</p><small class="review-hint">${esc(s.policy||'按原运行时语义检查')}</small>

    ${text?`<textarea data-value maxlength="20000" placeholder="填写昵称、文案或空值" aria-label="${esc(s.label)} 文字">${esc(val)}</textarea>`:`<div class="dyn-image-input">${item?.value?`<img alt="当前替换图" src="${esc(item.value)}"/>`:''}<label>选择本地图片<input type="file" data-image accept="image/png,image/jpeg,image/webp"/></label></div>${item?.image?`<small class="dyn-hash" title="${esc(item.image.sha256||'')}">${esc(item.image.name||'本地图片')} · ${item.image.width||'?'}×${item.image.height||'?'} · ${item.image.size?bytes(item.image.size):'体积未知'} · SHA-256 ${esc(item.image.sha256?.slice(0,12)||'未记录')}${pending&&!applied?' · 选择相同原图以恢复':''}</small>`:''}`}
    <div class="dyn-card-actions"><button data-apply class="primary">应用单槽</button><button data-reset class="quiet">恢复默认</button></div>
    <details class="dyn-options"><summary>${text?'业务字段 / 文字样式':'业务字段 / 图片适配'}</summary>
    <div class="dyn-binding"><label>业务字段<select data-binding>${opts(text?TEXT_BINDINGS:IMAGE_BINDINGS,binding.name)}</select></label><label class="dyn-inline"><input type="checkbox" data-required ${binding.required?'checked':''}/> 必填</label></div>
      <small class="review-hint">推测绑定需人工确认，非所有图层都是设计师指定槽位。</small>
      ${text?`<div class="dyn-fields"><label>字号（0 原样）<input data-option="fontSize" type="number" min="0" max="512" value="${options.fontSize}"/></label><label>颜色（空 原样）<input data-option="color" type="text" placeholder="#ffffff" maxlength="7" value="${esc(options.color)}"/></label>${field('family','字体',[['native','素材原样'],['Arial','Arial'],['sans-serif','系统无衬线'],['serif','衬线'],['monospace','等宽'],['Noto Sans','Noto Sans'],['Noto Sans Arabic','Noto Sans Arabic']],options.family)}${field('overflow','溢出',[['native','原生行为'],['shrink','缩小以适配'],['ellipsis','单行省略']],options.overflow)}${format==='VAP'?field('direction','文字方向（预览）',[['auto','自动'],['ltr','LTR'],['rtl','RTL']],options.direction):''}<label class="dyn-inline"><input data-option="bold" type="checkbox" ${options.bold?'checked':''}/> 加粗</label></div><small class="review-hint">字体需本机存在。无槽位宽度时无法可靠计算省略；非 VAP 的文字方向由运行时处理，排版仍需真机确认。</small>`:`<div class="dyn-fields">${field('fit','适配策略',[['native','素材原样'],['cover','CenterCrop'],['contain','AspectFit'],['stretch','FitXY']],options.fit)}<label class="dyn-inline"><input data-option="circle" type="checkbox" ${options.circle?'checked':''}/> 圆形裁剪</label></div><small class="review-hint">本地合成到槽位尺寸；未声明尺寸时使用原图，非方形素材请测试真机。</small>`}
    </details>
    </article>`;
  }).join('')}`:'<p class="empty-small">当前素材没有可识别的动态槽位。</p>'}</div>`;
}
