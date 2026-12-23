# MotionScope v0.2 · 从播放器到动效验收工作台
调研日期：2026-12-23。定位：语聊房/直播团队的轻量、本地、多格式交付验收工具，而不是动画制作平台。
 
## 同类工具与取舍
| 官方资料 | 可借鉴的能力 | MotionScope 处理 |
| --- | --- | --- |
| [Frame.io Comparison Viewer](https://help.frame.io/en/articles/9952618-comparison-viewer) | 版本比较、并排、同尺寸滑动和差异图 | 固定 A / B 两张实际捕获帧，不上传或并发启动两个播放器，差异统计可记录 |
| [Frame.io keyboard shortcuts](https://help.frame.io/en/articles/7785-keyboard-shortcuts-legacy) | 时间点、区间、快速逐帧 | 精确帧索引、Shift+方向键跳十帧、I/O 设置 A/B 候选点 |
| [PAGViewer image sequence](https://pag.io/docs/en/export-png.html) / [Preview Replacements](https://pag.io/docs/pag-edit.html) | 当前帧导出、文本和图片替换 | 保留透明 PNG 和动态预览，不声称导出改写后的源素材 |
| [LottieFiles Segments & Mockups](https://help.lottiefiles.com/hc/en-us/articles/9517076270233-segments-mockups) | 片段、目标场景及交接 | 内置 9:16 语聊房/直播间示意、用户截图、验收记录 |
| [LottieFiles Multi-player Test](https://help.lottiefiles.com/testing-animations-across-multiple-players) / [Spine Web Player](https://en.esotericsoftware.com/spine-player) | 运行时差异与格式专有检查 | 保持格式专有检查；真实多运行时对照和真机回归留作后续，不能以网页 FPS 冒充 App 性能 |
| [Tencent VAP](https://github.com/Tencent/vap/blob/master/README_en.md) | Alpha 视频及昵称、头像融合 | 延续 VAP/YYEVA 元数据与融合资源检查，保留视频定位近似说明 |
 
## 产品设计
- 三段式：导入/选择 → 预览（定位、场景、A/B 对比）→ 检查（元信息、动态资源、验收、API）。桌面三栏且独立滚动；900px 以下按素材/预览/检查切换，同一播放器继续留在当前页面。
- 中性工作台、低饱和紫色强调可操作状态；系统主题、手动浅色/深色。画布背景独立于主题，深浅色只是检查场景，不会改变源文件。
- 素材库分本地和示例，支持筛选及移除。本地导入不自动上传；关闭页面后不保存素材和隐私内容。
- 9:16 原创静态房间示意包含麦位/主播、聊天区、底栏和上下安全区参考线。仅用于遮挡与比例判断，不声称复现任何真实 App 布局。适应模式将素材居中约束到示意视口；手动缩放供细节查看。场景不进入 PNG。
- **对比**：保留一张 A 参考帧与当前 B 捕获帧，固定 A 后可切换素材。捕获以当前浏览器画布为准，视频定位近似；仅相同捕获尺寸启用滑动和差异图。差异算法比较 Alpha 及预乘 RGB，最大通道差 > 8/255 算差异；全透明隐藏 RGB 不算。对比限制桌面约 8.4MP、窄屏约 4.2MP，避免高分辨率帧消耗过多内存。不把差异百分比当作质量分数。
- **验收**：六类手动检查状态均默认待检查；可按实际项目填写包体积、画布宽高、时长、帧率约束，未填写不执行检查。帧率是文件声明/平均/采样，不是实测设备 FPS。问题标记包含时间、帧、动作/网格上下文和检查条件，切换上下文不误跳。记录可解决或删除；对比摘要可加入当前资产报告。
- v2 检查配置保留原素材包哈希校验，增加可选 review 字段（旧版本仍可读取基本配置），恢复时规范化值和上限；报告不包含截帧、参考图或源文件。验收页可复制 Markdown 摘要，便于群聊或 Issue 交接。仅主题持久化；会话验收数据依用户主动导出。
 
## 后续优先级
1. 批量素材规格汇总和可打印 HTML/PDF 报告（目前支持 Markdown 摘要与可恢复 JSON）。
2. 受控 PNG 帧序列导出（限制帧数与像素预算）；针对复杂素材提供缩略图/关键帧联系表。
3. Android/iOS 独立性能实测与运行时差异，必要时提供可复用的 native benchmark fixture。不要把网页渲染帧率与真机 SDK 性能混淆。
 
暂不引入账户、服务端、云分享或全量视频编辑；保持专注、本地与轻量。 
