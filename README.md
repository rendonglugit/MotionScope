# MotionScope

**Local-first animation review & handoff workbench · v0.4.0**

[![Live Demo](https://img.shields.io/badge/Live-Demo-176D72?style=for-the-badge&logo=githubpages&logoColor=white)](https://rendonglugit.github.io/MotionScope/)
[![Deploy GitHub Pages](https://github.com/rendonglugit/MotionScope/actions/workflows/pages.yml/badge.svg)](https://github.com/rendonglugit/MotionScope/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**[🌐 在线体验](https://rendonglugit.github.io/MotionScope/)** · [快速开始](#快速开始) · [支持格式](#导入约定) · [动态替换](#动态资源验收) · [开发与部署](#本地运行)

面向语聊房、直播及社交 App 礼物动效的开源交付验收工作台。设计、产品、QA 和客户端开发可以在同一工具中检查素材、模拟业务场景、验证图文替换、对比版本并交接报告。

**本地解码，不上传素材；无需登录、服务器或数据库。** 通过 GitHub Pages 使用，适合日常动效交付前的检查，但不代替原生 SDK 真机验证。

## 快速开始

1. 打开[在线工作台](https://rendonglugit.github.io/MotionScope/)，直接选择内置示例体验，无需安装。
2. 拖入自己的动画文件或完整素材包，检查尺寸、时长、资源依赖和播放效果。
3. 默认进入「素材检查」，在干净画板中检查透明边缘、逐帧和版本对比；切换「手机场景」后，从右侧「场景」选择机型、业务模板或本地截图，调整播放器尺寸、位置与 `Contain / Cover / Fill` 适配。整机全览用于布局，聚焦播放器用于观察。
4. 进入「动态」，编辑文字或图片，再应用单槽、全部草稿或批量测试数据；高级设置用于确认业务字段和适配。进入「验收」记录问题及规格规则。
5. 「标记问题」会暂停当前帧；在验收页记录后可跳转复查。「导出报告」包含元信息和检查记录，「导出配置」用于恢复，两者均为 JSON；也可复制 Markdown 摘要。原素材与报告分别交接。

## v0.4 工作台重构

- **重新组织操作路径**：素材库、专注预览、检查面板三列；中等屏幕可独立展开预览或检查，手机端在三视图间切换。浅色与深色共享语义化颜色与统一控件。
- **素材检查 / 手机场景明确分离**：不同背景独立保存，手机设置集中在「场景」，素材模式不会响应隐藏的容器操作；每份素材保留自身的时间、机型、布局与截图会话。
- **场景真实几何**：聚焦使用明确裁切与中心变换，边界展示不改变 Cover 裁切；模拟场景适应机型比例，系统装饰只绘制一次。
- **交付准确性**：场景布局或背景变化使相关检查回到待检查；导出配置不含背景截图，恢复时不会伪造该场景已验收。A–B 范围内播放、逐帧、验收草稿与动态槽位筛选状态更稳定。
- **功能不减配**：保留 10 类格式、12 个示例、动态替换、Spine / 雪碧图配置、版本对比、规格规则、JSON / Markdown 交接与本地处理约束。

[交互重构、缺陷与测试记录](docs/workbench-v04.md)。

## v0.3.1 可靠性修复

- 恢复检查配置采用事务式更新：完整验证哈希、动态槽位并成功恢复播放器后才提交状态；失败保留原记录。动态内容、业务字段、依赖及规格变化时，相关手动结论重新标记为待检查。
- 批量导入按每个主素材的实际依赖关联，不把独立动画计入其他报告；支持素材与唯一匹配的检查报告一起导入，并兼容旧版完整导入清单。
- VAP 单帧融合位置容量与纹理数量分离，支持同一动态资源多次出现；浏览器/GPU 无法完整渲染时明确报错。
- Spine 按选定动作和皮肤进行有限采样并固定镜头，避免初始动作范围造成裁切；区分骨架声明尺寸与 720 × 720 预览截帧，不同镜头投影仅并排对比。
- 增加会话资源总量、静态图片解码前尺寸检查和动态图片总量限制；移除有动态编辑的素材前确认。

更多：[v0.3.1 缺陷回归与边界](docs/reliability-v031.md)。

## v0.3 更新重点

- **动态槽位契约**：按真实 key / editableIndex 与资源类型定位；绑定昵称、头像、房间、连击等业务字段，标记必填项。
- **业务压力场景**：常规、超长昵称、阿拉伯语 / RTL、Emoji、空值与缺省头像、横图、纵图七类可复用测试数据；单槽、批量应用及独立恢复。
- **可复现交接**：替换图片 SHA-256、图文独立状态、每素材会话保留、原生 Android / iOS 绑定示例。
- **格式扩展**：内置 PAG 可编辑图文真实样例；Spine 4.2 普通 region 图片替换与组合皮肤。

v0.2 建立了版本对比、场景模拟、规格约束、问题标记和验收报告；v0.3 在此基础上完善动态资源验收。

## 核心功能

| 工作环节 | 已实现能力 |
| --- | --- |
| 导入与素材管理 | 10 类格式、12 个内置示例；文件、多文件、文件夹、ZIP / dotLottie；独立素材包关联、同名冲突与缺失提示 |
| 播放与检查 | 播放 / 暂停、逐帧、帧索引跳转、倍速、循环、A–B 区间（I/O 设置候选点）；尺寸、体积、时长、帧率、帧数来源、播放器版本 |
| 场景与画面 | 透明棋盘、白色、深色、自定义背景和房间截图；热门手机机型框（iPhone 16 Pro / iPhone 8 / 2x 全面屏 / Android 1080×2400 / 1080×1920）及灵动岛/挖孔/Home Bar 安全区参考线；语聊房及直播间模拟；播放器 View 独立宽高、`Contain / Cover / Fill`、拖拽/快捷业务定位（主持位/麦位/横幅/礼物区）、独立素材检查与整机 / 聚焦观察、边界提示、原始透明帧 PNG 导出 |
| 版本对比 | 固定参考帧 A，与另一素材或时间点 B 并排、同尺寸、同投影滑动及透明像素差异图；不启动第二个解码器 |
| 验收协作 | 手动检查清单、项目规格规则、帧时间点问题标记及解决状态；复制 Markdown 摘要、导出可恢复 JSON 配置 |
| 格式专属 | 动态槽位与 API 参考；Spine 动作、皮肤及调试骨骼；规则雪碧图行列、有效帧数、FPS、原图与网格预览 |
| 界面 | 系统 / 浅色 / 深色主题、本地与示例素材筛选及移除、平板双区域布局、手机素材 / 预览 / 检查三视图 |

内置示例覆盖 Lottie、PAG、SVGA、VAP、YYEVA、Spine、Spritesheet、APNG、WebP、GIF，可下载；来源与许可见素材信息及 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 动态资源验收

支持的替换能力取决于素材的结构和导出选项；能被识别的图层不一定是业务可交付槽位，需由设计与开发确认。

| 格式 | 文字 | 图片 / 皮肤 | 定位方式与限制 |
| --- | --- | --- | --- |
| SVGA | 支持叠加文字 | 支持位图 | imageKey + 类型，同一 key 的图文独立；Web 文字排版与原生可能不同 |
| Lottie | 支持可识别文字层 | 支持图像资产 | JSON 图层路径 / asset ID，原生 KeyPath 需另行确认；字形导出可能限制替换 |
| PAG | 支持可编辑文字 | 支持可编辑图片 | editableIndex；同索引图层一起修改，不可编辑图层不提供替换 |
| VAP | 支持融合文字 | 支持融合图片 | srcTag，尊重素材 fitType；自定义文字样式采用本地栅格预览 |
| YYEVA | 支持融合文字 | 支持融合图片 | effectTag，须完整精确匹配 |
| Spine 4.2 | 不提供 | 普通 region 图片、组合现有皮肤 | skin / slot / attachment；不支持 mesh 或 sequence 图片替换 |
| Spritesheet / APNG / WebP / GIF | 不提供 | 不提供 | 播放、检查与帧导出，不提供业务动态槽位 |

**操作示例**：选择 PAG 可编辑文字或图片示例，在「动态资源」中设置业务字段 → 选择测试预设并点击「生成并应用」，或手动选择本地图文并点击「应用单槽 / 应用全部待修改」→ 检查适配、溢出与遮挡 → 点击「复制绑定契约」，将实际 key、类型、尺寸和预览参数交给客户端开发。可按 key、类型和修改状态筛选槽位；恢复默认不会影响其他槽位。

图片支持素材原样、CenterCrop、AspectFit、FitXY 和圆形裁剪；文字可设置字体、字号、颜色、加粗、缩小或单行省略，实际效果受格式与可用字体影响。必填计数只代表是否已应用，不是自动质量验收。

导出的 JSON 记录已应用状态、绑定、适配与图片哈希，不嵌入原始图片；私人图像需要重选同一原图并校验 SHA-256。待应用草稿不会进入报告，合成预设能否自动恢复取决于哈希校验结果。

详细说明：[动态工作台 v0.3](docs/dynamic-workbench.md) · [Android / iOS 原生接入参考](docs/native-dynamic-bindings.md)。

## 典型验收流程

1. 导入旧版本，拖动时间线或输入帧索引，点击图钉固定参考 A。
2. 导入新版本，定位同一时间或帧，点击对比。尺寸或 Spine 镜头投影不一致时仅并排；同尺寸同投影可以滑动和查看像素差异。
3. 在「验收」中填写项目规格规则、手动检查状态；发现问题时点「标记」，输入描述和优先级。点击时间点标记可回跳原动作/网格。
4. 在动态资源栏绑定发送/接收者字段、选择测试预设或本地图文，应用全部待修改。导出检查报告交接，接收方导入同一素材包后恢复配置。结果是浏览器检查记录，不代替 Android/iOS 真机验收。

产品取舍和交互规范见 [验收工作台 v0.2](docs/workbench-v02.md)。

## 本地运行

需要 Node.js 24 和 pnpm 11.25.0：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm test
pnpm build
pnpm preview
```

默认素材已经随工程提供，运行无需重新下载。播放器与 WASM 均由本站点提供；按格式懒加载。

## 发布到 GitHub Pages

1. 将本工程推送到你的 GitHub 仓库，默认分支使用 `main`。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main`，或手动运行 **Deploy GitHub Pages** workflow。
4. 成功后访问 `https://<username>.github.io/<repository>/`；用户主页仓库则为 `https://<username>.github.io/`。

已提供 `.github/workflows/pages.yml`，自动执行锁定依赖安装、测试、构建与 Pages 发布。Vite `base: './'` 支持仓库子路径。`dist/` 为完整静态产物，包括示例、WASM 和依赖许可。不要使用 `file://` 直接打开 HTML。

本项目的线上地址为 **[https://rendonglugit.github.io/MotionScope/](https://rendonglugit.github.io/MotionScope/)**。每次推送到 `main` 都会自动执行测试、构建并部署；实际结果以顶部部署状态徽章和 [Actions 运行记录](https://github.com/rendonglugit/MotionScope/actions/workflows/pages.yml) 为准。

首次部署若在 `actions/configure-pages` 提示 `Get Pages site failed / Not Found`，请先确认 Pages 的 Source 为 **GitHub Actions**，再重新运行失败工作流，或推送新的提交触发部署。

## 导入约定

| 格式 | 输入 | 限制 |
| --- | --- | --- |
| Lottie | JSON，或 JSON + 图片，或 ZIP / .lottie | SVG light 播放器不执行 AE 表达式；远程图片需本地提供；字体用系统字体；字形可能限制文字替换 |
| PAG | .pag | libpag 4.1.8 单线程 WASM / WebGL；字体需本机可用 |
| SVGA | .svga | 接入 2.3.2 播放器，支持 proto 和旧 ZIP 解析；音频未启用 |
| VAP | 含 vapc 的 MP4，或 MP4 + 配套 JSON | 优先内嵌配置，其次同目录同名 JSON；手动选择 VAP 时接受同目录唯一配置；动态资源预览注入 |
| YYEVA | 带内嵌元数据的 MP4 | 不能用普通 MP4 假装 YYEVA；需浏览器支持其视频编码 |
| Spine | 4.2 JSON / skel + .atlas + PNG，或 ZIP | 只支持 4.2 导出；其他版本明确报错；物理使用静态检查模式 |
| Spritesheet | PNG / JPG / 静态 WebP | 规则无间距网格；设置行列、有效帧数和 FPS。不规则 atlas 暂不支持 |
| APNG | .apng 或动画 .png | UPNG.js 解码并合成 |
| WebP | 动画 .webp | ANMF 解析、按 blend / disposal 合成，浏览器需能解码 WebP |
| GIF | .gif | gifuct-js 解码，Canvas 按 disposal 合成 |

MP4 自动判断：优先读取合法 ISO BMFF `vapc` box，其次同目录同名 VAP JSON，否则尝试 YYEVA。可在素材信息/动态资源面板手动选择协议，即使加载失败也可纠正。每次导入和每个 ZIP 独立为素材包，同名目录资源不得跨包匹配；需要补齐时点击「补充依赖」，修改已有依赖请重新导入完整包。

**帧语义**：GIF/APNG/WebP 使用每帧时长，FPS 是平均值；Spine 按 30 FPS 采样；PAG 总帧数由时长与帧率计算；视频 seek 是近似定位，不保证精确匹配编码帧。性能和画面需在 App 真机继续验证。

VAP 使用视频解码帧同步调度，暂停后停止绘制，连续拖动进度条会合并定位请求。检查报告中的 `diagnostics` 记录调度模式、绘制计数和回调状态；排查细节见 [VAP review 与回归验证](docs/VAP-review.md) 与 [安全和验收准确性修复](docs/inspection-hardening.md)。

单文件限制 100 MB；每次导入最多 500 个文件 / 250 MB；会话保留的本地素材最多 1500 个文件 / 500 MB。静态图片和替换图在解码前检查头部尺寸（单张 16MP / 8192px）；Lottie 图像、Spine atlas 与替换图按各自总像素预算检查（32MP），GIF/APNG/WebP 动图原有约 240 MB 解码像素预算。动态原始图片单张 10 MB、每素材应用及草稿总计 40 MB、全会话 80 MB。以上是输入与解码预算，并非浏览器真实内存或显存上限。

## 协作与隐私

没有上传接口或云端存储。本地导入不会自动发送文件；远程 Lottie 图片不会自动请求。默认示例和运行时来自本站。图片替换只接收本地文件。

导出配置包含手动输入的文字（可能是昵称），发送前请检查。报告、素材文件需通过你选择的渠道另行发送；github.io 链接本身不能让别人读取你的本地素材。配置 v2 恢复校验主文件及素材包相对路径、大小、SHA-256，并记录原始动态图片哈希；恢复失败不会覆盖原检查记录，待补原图的相关检查项将回到待检查。兼容 v1（仅主文件校验，提示重新导出）。图片及自定义截图场景需重新选择；含截图的恢复会重置透明/场景/真机验收状态，内置模拟场景可恢复。单份截图最多 20 MB，会话截图合计最多 80 MB。报告包含验收清单、问题说明和对比元数据，不包含对比图片。关闭页面后素材与验收记录不保留，需主动导出；仅主题偏好本地持久化。

## 结构与扩展

- `src/layout.js` / `src/style.css` / `src/tokens.css`：工作台视图、响应式布局与主题规范。
- `src/main.js`：工作台状态、文件列表、交接配置、场景几何与播放调度。
- `src/core.js`：格式识别、资源关联、ZIP 限制、动图元信息及网格校验。
- `src/adapters/`：各格式适配器，统一 `meta / seek / snapshot / destroy` 基础接口，动态格式实现 `replaceBatch`。
- `src/dynamic.js` / `src/dynamic-panel.js`：动态槽位模型、绑定契约、测试数据、图片适配以及验收界面。
- `public/samples/`：随站点发布的默认素材。
- `tests/core.test.js`：解析边界、时间语义、双模式、聚焦几何、资源关联、压缩包、默认文件真实性。
- `tests/browser-review.py` / `tests/browser-ux.py`：浏览器回归、实际样例加载和响应式交互检查（Python Playwright）。
- `tests/review.test.js`：元数据校验、VAP box、素材包隔离与配置路径/时间线回归。
- `tests/dynamic.test.js`：图文独立槽位、配置恢复、业务绑定、图片适配、文本测试数据。
- `scripts/`：原创示例生成、官方示例采集、许可收集。
- `docs/需求评估与竞品调研.md`：实现前的研究。

## 产品边界与后续方向

- 当前定位是浏览器动效预检与交付协作，不是 AE / Spine 编辑器；替换不会改写源动画，报告也不会打包素材。
- 原生 SDK 版本、字体、视频定位、复杂 RTL / Emoji 排版、音频与实际设备性能仍需 Android / iOS 真机验收；不把网页 FPS 或差异百分比当作原生性能或合格结论。
- 后续方向：批量素材规格汇总、可打印报告、受控 PNG 帧序列 / 关键帧联系表，以及独立原生运行时对照。以上为规划，非当前已实现功能。

## 文档索引

- [工作台重构与逻辑审查 v0.4](docs/workbench-v04.md)
- [工作台设计与竞品调研 v0.2](docs/workbench-v02.md)
- [v0.3.1 缺陷回归与边界](docs/reliability-v031.md)
- [动态资源验收工作台 v0.3](docs/dynamic-workbench.md)
- [Android / iOS 原生动态接口参考与验收边界](docs/native-dynamic-bindings.md)
- [VAP 调度与回归验证](docs/VAP-review.md)
- [安全和验收准确性修复](docs/inspection-hardening.md)
- [第三方运行时与素材许可](THIRD_PARTY_NOTICES.md)

## 许可

应用代码及原创示例为 MIT。播放器和第三方示例保留各自许可；**Spine Runtime 使用独立许可**，请阅读 [Spine Runtimes License](https://esotericsoftware.com/spine-runtimes-license) 和随工程提供的许可文本。开源应用本身不授予 Spine Editor 许可。
