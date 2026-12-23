import {escapeHTML as esc} from './core.js';
import {CHECKS,CHECK_STATUS,SEVERITY,BUDGET_FIELDS,reviewSummary,evaluateBudget} from './review.js';
const secs=n=>Number(n.toFixed(3)).toString()+'s';
export function reviewCounts(review){
  const c=reviewSummary(review);
  return `<span><strong>${c.pass}</strong> 通过</span><span><strong>${c.fail}</strong> 待修改</span><span><strong>${c.pending}</strong> 待检查</span><span><strong>${c.unresolved}</strong> 未解决问题</span>`;
}
export function reviewPanel(review,meta,bytes,context,time,frame){
  const values=evaluateBudget(review.budget,meta,bytes);
  const marks=review.marks.map((m,i)=>({m,i})).sort((a,b)=>a.m.time-b.m.time);
  const comparable=review.comparisons||[];
  return `<div class="review-section"><div class="review-title"><h2>验收记录</h2><button id="copy-review" class="quiet">复制摘要</button></div><p class="review-hint">手动检查，不自动宣告通过；真机验证单独记录。切换素材不会丢失本次会话记录。</p><div class="review-counters" id="review-counters">${reviewCounts(review)}</div>
    ${CHECKS.map(([id,label])=>`<div class="review-check"><label for="check-${id}">${label}</label><select id="check-${id}" data-check="${id}" data-status="${review.checks[id]}">${Object.entries(CHECK_STATUS).map(([key,name])=>`<option value="${key}" ${key===review.checks[id]?'selected':''}>${name}</option>`).join('')}</select></div>`).join('')}
    </div><div class="review-section"><h3>规格规则（可选）</h3><p class="review-hint">按项目标准填写；空白代表不检查。体积按整个导入素材包统计；帧率为文件声明、平均值或检查采样，不是实际设备性能。</p><div class="review-budget">${BUDGET_FIELDS.map(([id,label,unit,min,max])=>`<label>${label} · ${unit}<input type="number" class="review-input" id="budget-${id}" min="${min}" max="${max}" step="any" value="${review.budget[id]??''}" placeholder="未设置"/></label>`).join('')}</div><button id="apply-budget" style="margin-top:8px">应用规则</button>
    ${values.length?values.map(r=>`<p class="budget-result" data-pass="${r.pass}">${r.pass?'✓ 合规':'! 超出规则'} · ${r.label}：${Number(r.actual.toFixed(2))} / ${r.limit} ${r.unit}</p>`).join(''):'<p class="review-hint">未配置自动规格规则。</p>'}
    </div><div class="review-section"><h3>时间点标记 · ${review.marks.length}</h3><p class="review-hint">记录当前帧出现的问题或备注，点击标记跳回原时间。视频定位为近似值。</p><textarea id="mark-note" class="review-note" maxlength="500" placeholder="例如：头像边缘出现白边、首尾跳帧…" aria-label="标记说明"></textarea><div class="review-form-controls"><select id="mark-severity" class="form-input" aria-label="问题严重程度">${Object.entries(SEVERITY).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select><button id="add-review-mark" class="primary">记录当前帧</button></div>
    <p class="review-hint" id="mark-current">${secs(time)} · F${frame} · ${esc(context.label)}</p>
    ${marks.length?marks.map(({m,i})=>`<article class="review-mark ${m.resolved?'resolved':''}" data-severity="${m.severity}"><div class="review-mark-head"><button class="quiet" data-jump-mark="${i}" ${m.context!==context.key?'disabled':''} title="${m.context!==context.key?'切换到对应动作或网格后复查':'跳转时间点'}"><span class="mono">${secs(m.time)} · F${m.frame}</span></button><small>${SEVERITY[m.severity]} ${m.resolved?'· 已解决':''}</small></div><p>${esc(m.note)}</p><small>${esc(m.contextLabel)}${m.conditions?' · '+esc(m.conditions):''}${m.context!==context.key?' · 其他时间线':''}</small><div class="review-mark-actions"><button class="quiet" data-resolve-mark="${i}">${m.resolved?'重新打开':'标为已解决'}</button><button class="quiet" data-delete-mark="${i}">删除</button></div></article>`).join(''):'<p class="review-hint">暂无标记。</p>'}
    </div><div><h3>帧对比记录 · ${comparable.length}</h3><p class="review-hint">从预览区固定参考帧，再选择另一版本或时间点对比；可把数值和时间点添加到报告。像素差异不是验收结论。</p>${comparable.map((c,i)=>`<article class="review-mark"><small>${esc(c.baseline.name)} · F${c.baseline.frame} → ${esc(c.current.name)} · F${c.current.frame}</small><p>${c.percent===null?(c.reason==='framing'?'镜头投影不同，仅视觉对比':'尺寸不同或无法等比比较，仅视觉对比'):`${c.percent.toFixed(2)}% 像素差异（阈值 8）`}</p><button class="quiet" data-delete-comparison="${i}">删除记录</button></article>`).join('')}</div>`;
}
