// Stable view structure. The stage, timeline and inspector are independent regions.
export function workbenchLayout(icon,devices,esc){
  return `
<header class="app-header">
  <button class="brand quiet" id="nav-workbench" aria-label="MotionScope 工作台">
    <span class="brand-mark">${icon('activity')}</span><span class="brand-word">Motion<span>Scope</span><small>动效验收工作台</small></span>
  </button>
  <div class="header-context"><span class="privacy">${icon('shield-check')} 本地处理</span><span class="header-divider"></span><button class="quiet help-link" id="nav-capabilities">格式支持</button><button class="quiet help-link" id="nav-guide">${icon('book-open')}<span>使用指南</span></button></div>
  <div class="header-actions">
    <label class="theme-control"><span>主题</span><select id="theme-choice" aria-label="界面主题"><option value="system">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select></label>
    <button id="export-top" class="secondary" title="导出当前素材的验收报告">${icon('download')}<span>导出报告</span></button>
    <button class="primary" id="upload-main">${icon('upload')}<span>导入素材</span></button>
  </div>
</header>
<nav class="mobile-views" role="tablist" aria-label="工作区">
  <button role="tab" data-view="library" aria-selected="false">${icon('folder-open')}素材库 <span id="mobile-count"></span></button>
  <button role="tab" data-view="preview" aria-selected="true">${icon('play')}预览</button>
  <button role="tab" data-view="inspect" aria-selected="false">${icon('layers')}检查</button>
</nav>
<main class="shell">
  <aside class="sidebar panel" aria-label="素材库">
    <div class="panel-heading"><div><h2>素材库 <span id="file-count" class="count">0</span></h2><p>当前浏览器会话</p></div><button class="icon quiet" id="add-files" aria-label="添加素材" title="添加本地文件">${icon('plus')}</button></div>
    <div class="library-types" role="group" aria-label="素材来源"><button data-library="local" aria-pressed="false">本地 <span id="local-count">0</span></button><button data-library="demo" aria-pressed="true">示例 <span id="demo-count">12</span></button><button data-library="all" aria-pressed="false">全部</button></div>
    <div class="library-filter"><label class="search-wrap">${icon('search')}<input id="search" type="search" placeholder="搜索文件名或格式" aria-label="搜索素材"/></label></div>
    <div class="section-label" id="library-label">内置示例</div><div id="file-list" class="file-list"></div>
    <div class="sidebar-bottom"><button id="upload-folder">${icon('folder-open')} 导入文件夹</button><p>拖拽文件 / ZIP 素材包<br>关闭页面后不保留本地素材</p><button class="mobile-help quiet" id="help-mobile">使用指南 / 格式支持</button></div>
  </aside>
  <section class="center" aria-label="素材预览">
    <div class="preview panel" id="preview" data-mode="inspect">
      <div class="preview-top">
        <div class="current-file"><div class="current-icon">${icon('file-json')}</div><div class="current-title"><span class="eyebrow" id="current-source">内置示例</span><div class="current-name-row"><strong id="current-name">选择素材</strong><span class="badge" id="current-format">—</span></div></div></div>
        <div class="stage-mode-switch" role="tablist" aria-label="预览模式"><button type="button" role="tab" data-stage-mode="inspect" aria-selected="true">素材检查</button><button type="button" role="tab" data-stage-mode="phone" aria-selected="false">手机场景</button></div>
      </div>
      <div class="stage-tools">
        <div class="tool-group"><span class="tool-label">背景</span><div class="swatches"><button class="swatch selected" data-bg="checker" title="透明棋盘" aria-label="透明棋盘背景"></button><button class="swatch" data-bg="white" title="白色" aria-label="白色背景"></button><button class="swatch" data-bg="dark" title="深色" aria-label="深色背景"></button><label class="color-swatch" title="自定义背景色"><input id="bg-color" type="color" value="#eae6f3" aria-label="自定义背景色"/></label></div></div>
        <div class="stage-tool-right tool-group">
          <select class="zoom" id="zoom" aria-label="预览缩放"><option value="fit">适应画布</option><option value="0.5">50%</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select>
          <button class="quiet" id="focus-player" title="放大并居中到播放器区域" hidden>聚焦播放器</button><button class="quiet" id="container-toggle" hidden>${icon('scan')}<span>场景设置</span></button><button class="quiet" id="bounds" aria-pressed="false" title="显示素材及容器边界">${icon('scan')}<span>边界</span></button>
          <button class="icon quiet" id="fullscreen" title="全屏预览" aria-label="全屏预览">${icon('maximize')}</button>
        </div>
      </div>
      <div class="stage" id="stage" data-bg="checker"><div class="stage-head"><span id="stage-mode">透明背景</span><span id="stage-size" class="mono">—</span></div>
        <div class="stage-center" id="stage-center"><div id="scene-viewport" class="scene-viewport"><div id="scene-frame" class="scene-frame">
          <div id="scene-mock" class="scene-mock" hidden aria-hidden="true"></div>
          <div class="artboard" id="artboard"><div id="artboard-media" class="artboard-media"></div><div class="resize-controls" id="resize-controls" hidden>${['nw','n','ne','e','se','s','sw','w'].map(d=>`<button type="button" class="resize-handle" data-resize="${d}" aria-label="调整播放器尺寸 (${d})" title="拖拽调整播放器尺寸 · 双击重置"></button>`).join('')}</div></div>
          <div id="device-overlay" class="device-overlay" hidden aria-hidden="true"></div>
        </div></div></div>
        <div class="stage-foot"><span id="stage-caption">导入素材开始检查</span><span id="stage-scale" class="mono">—</span></div>
        <div class="loading" id="loading" role="status"><div class="spinner"></div><span id="loading-text">正在准备播放器…</span></div>
      </div>
      <div class="playback">
        <div class="timeline-labels"><span class="timeline-title">时间线 <strong id="frame-label" class="mono" title="帧索引从 0 开始">FRAME —</strong></span><span id="fps-label" class="mono">—</span><div class="timeline-actions"><label class="frame-jump">跳至帧 <input id="frame-jump" type="number" min="0" step="1" value="0" aria-label="输入目标帧（从零开始）"/></label><button id="range-toggle" class="quiet" aria-expanded="false">A–B 区间</button></div></div>
        <input id="timeline" class="timeline" type="range" min="0" max="1000" value="0" step="1" aria-label="动画时间线"/><div class="mark-track" id="mark-track" hidden aria-label="时间点标记"></div>
        <div class="transport"><span id="time-display" class="time mono">00:00.00 / 00:00.00</span><div class="transport-group transport-main"><button id="first" title="第一帧" aria-label="第一帧">${icon('skip-back')}</button><button id="previous" title="上一帧 (←)" aria-label="上一帧">${icon('chevron-left')}</button><button id="play" class="play" title="播放 / 暂停 (空格)" aria-label="播放">${icon('play')}</button><button id="next" title="下一帧 (→)" aria-label="下一帧">${icon('chevron-right')}</button><button id="last" title="最后一帧" aria-label="最后一帧">${icon('skip-forward')}</button></div><div class="transport-group transport-options"><select id="speed" aria-label="播放速度"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1.0×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select><button id="loop" class="on" title="循环播放" aria-label="循环播放" aria-pressed="true">${icon('repeat')}</button></div></div>
        <div id="range-settings" class="range-settings" hidden><label>起点 <input id="range-a" type="number" min="0" value="0" step="0.01" class="frame-input"/> s</label><button id="set-range-a" title="当前时间设为 A（I）">设 A</button><label>终点 <input id="range-b" type="number" min="0" value="0" step="0.01" class="frame-input"/> s</label><button id="set-range-b" title="当前时间设为 B（O）">设 B</button><button id="apply-range" class="primary">应用</button><button id="clear-range" class="quiet">清除</button></div><span id="range-chip" class="range-chip" hidden></span>
      </div>
      <div id="reference-bar" class="reference-bar"><div class="reference-status"><span class="eyebrow">版本对比</span><span id="reference-info">尚未固定 A 参考帧</span></div><div class="reference-actions"><button id="pin-frame" title="固定当前帧为 A 参考">${icon('pin')} 固定 A</button><button id="compare-frame" title="与已固定参考帧对比">${icon('git-compare-arrows')} 对比 B</button><button class="icon quiet" id="clear-reference" aria-label="清除参考帧" title="清除参考帧" hidden>${icon('x')}</button></div></div>
      <div class="preview-actions"><button class="quiet" id="mark-frame" title="记录当前帧的问题">${icon('flag')} 标记问题</button><button class="quiet" id="screenshot" title="导出当前素材透明帧（不包含场景）">${icon('camera')} 透明帧 PNG</button><button class="quiet" id="reset" title="恢复原素材与动态内容">${icon('rotate-ccw')} 恢复原素材</button></div>
    </div>
  </section>
  <aside class="right panel" aria-label="检查与验收">
    <div class="inspector-heading"><h2>检查面板</h2><span id="inspector-state" class="eyebrow">素材检查</span></div>
    <div class="tabs" role="tablist" aria-label="检查面板">
      <button data-tab="overview" class="active" role="tab" aria-selected="true">概览</button><button data-tab="resources" role="tab" aria-selected="false">动态 <span id="slot-count" class="tab-count" hidden></span></button><button data-tab="scene" role="tab" aria-selected="false">场景</button><button data-tab="review" role="tab" aria-selected="false">验收 <span id="issue-count" class="tab-count" hidden></span></button><button data-tab="api" role="tab" aria-selected="false">接入</button>
    </div>
    <div id="inspector" class="inspector"></div>
    <div id="scene-inspector" class="inspector scene-inspector" hidden>
      <h2>手机场景模拟</h2><p class="review-hint">检查动效在目标屏幕中的位置、占比和遮挡。素材原始尺寸不受场景设置影响。</p>
      <div id="scene-inactive" class="empty-card"><strong>当前为素材检查模式</strong><p>切换到手机场景后，可以选择机型、房间模板、背景截图和播放器区域。</p><button class="primary" id="scene-activate">启用手机场景</button></div>
      <div id="scene-active" hidden>
        <div class="config-section"><h3>01 · 目标屏幕</h3><label class="stack-label">机型 / 分辨率<select id="device-model" aria-label="手机机型">${Object.entries(devices).filter(([id])=>id!=='none').map(([id,d])=>`<option value="${id}">${esc(d.label)}</option>`).join('')}<option value="custom" hidden>截图尺寸</option></select></label>
        <label class="stack-label">场景背景<select id="scene-preset" aria-label="场景模拟"><option value="">纯色 / 透明</option><option value="room">语聊房模拟</option><option value="live">直播间模拟</option><option value="scene" hidden>本地背景截图</option></select></label>
        <button id="scene-bg" class="block">${icon('image')} 选择房间截图</button><p id="scene-image-info" class="review-hint">截图只保留于本次会话，不会导出原图。</p></div>
        <div id="container-settings" class="config-section"><h3>02 · 播放器区域</h3><p class="review-hint">在整机视图拖拽区域移动；开启边界后拖动控制点缩放。聚焦模式仅供观察。</p>
        <label class="stack-label">尺寸预设<select id="container-preset"><option value="match">匹配素材（原始尺寸）</option><option value="fill-canvas">铺满屏幕</option><option value="9:19.5">全面屏 9:19.5</option><option value="9:16">竖屏 9:16</option><option value="16:9">横屏 16:9</option><option value="1:1">1:1 方形</option><option value="custom" disabled>自定义尺寸</option></select></label>
        <div class="grid-form"><label>宽度 px<input id="container-w" type="number" min="1" max="8192" step="1"/></label><label>高度 px<input id="container-h" type="number" min="1" max="8192" step="1"/></label></div>
        <div id="container-pos-fields"><div class="grid-form"><label>X px<input id="container-x" type="number" min="-8192" max="8192" step="1"/></label><label>Y px<input id="container-y" type="number" min="-8192" max="8192" step="1"/></label></div><label class="stack-label">快速定位<select id="container-align"><option value="">选择位置…</option><option value="center">居中</option><option value="fill">铺满屏幕</option><option value="top-banner">顶部进场区</option><option value="bottom-gift">底部礼物区</option><option value="host-seat">语聊房 · 主持位</option><option value="seat-1">语聊房 · 1 号麦位</option></select></label></div>
        <label class="stack-label">缩放适配<select id="container-fit"><option value="contain">Contain · 完整展示</option><option value="cover">Cover · 居中裁剪</option><option value="fill">Fill · 拉伸填满</option></select></label><button id="container-reset" class="block">${icon('rotate-ccw')} 重置播放器区域</button>
        </div>
        <div class="info-block"><strong>${icon('info')} 仅模拟画面</strong><p>这里不是 Android / iOS 真机性能测试。导出 PNG / A-B 对比只记录透明素材帧，不含手机外框或截图。</p></div>
      </div>
    </div>
    <div class="inspector-bottom"><button id="restore-config-direct" class="quiet">${icon('upload')} 恢复配置</button><button id="export-config">${icon('file-json')} 导出配置</button></div>
  </aside>
</main>
<footer class="status-bar"><span class="status-left"><span class="dot"></span><span id="status-note">本地解码 · 不上传导入素材</span></span><span class="status-right"><kbd>Space</kbd> 播放 <kbd>←</kbd><kbd>→</kbd> 逐帧 <span>v0.4.0</span></span></footer>
<input id="file-input" type="file" multiple hidden accept=".pag,.svga,.json,.lottie,.zip,.skel,.atlas,.mp4,.png,.apng,.webp,.gif,.jpg,.jpeg"/><input id="folder-input" type="file" webkitdirectory multiple hidden/><input id="scene-input" type="file" accept="image/png,image/jpeg,image/webp" hidden/><input id="config-input" type="file" accept=".json" hidden/>
<dialog id="dialog"><div class="dialog-head"><h2 id="dialog-title"></h2><button class="icon quiet" id="dialog-close" aria-label="关闭">${icon('x')}</button></div><div class="dialog-body" id="dialog-body"></div></dialog><div class="drop-overlay" id="drop-overlay">松开文件，导入素材</div><div id="toast" class="toast" role="status"></div>`;
}
