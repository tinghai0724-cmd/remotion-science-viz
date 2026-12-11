---
name: remotion-science-viz
description: 用 Remotion 把科学/知识类过程做成可参数化、可复现的短视频（竖屏 9:16 优先）。当需求涉及「用代码渲染的科普动画 / 教学视频 / 知识类短视频 / 过程演示（雷电、天体、解剖、机械、物理过程）」、要求画面里时间-尺度-读数彼此自洽、要求一个模板能批量换主题出片、或明确要求 Remotion / 逐帧确定性渲染时使用；也用于把已有的 canvas/HTML 逐帧动画升级成工程化视频流水线。不适用于纯实拍剪辑、纯文生视频（抽卡式生成）或只需要一张静态图的场景。
---

# Remotion 科学可视化视频

一套「先定时间轴 → 再定标度 → 再写几何 → 再写纯函数组件 → 最后渲染验收」的方法论。
产出物永远是三层：**剧情（Composition）**、**可视化组件（viz）**、**时间与物理（motion）**。

## 1. 先判断走不走这条路

命中任一条就走代码渲染：

- 画面里出现**精确读数、比例、分步过程**（毫秒数、距离、帧号、阶段名），生成模型编不准。
- 需要**同一套画面换参数多次出片**（不同地点、不同量级、不同语言）。
- 需要**可复现**：同一份代码任何时候渲染都逐帧一致，方便改稿和 A/B。

写实氛围、毛发、真人质感交给视频生成模型；两者可以混剪（氛围镜头用生成，读数与过程用代码）。

判断一份已发布视频是不是代码渲染，看这些硬痕迹：雨丝等长等距、天际线带镜像倒影、闪电是折线描边、HUD 数字单调自洽、首尾帧底图几乎完全相同（SSIM 高）。

## 2. 三层结构（不许越界）

```
src/
├── motion.ts        # ★ 时间轴 + 标度 + 所有派生量，纯函数，不 import React
├── Root.tsx         # 唯一的尺寸/帧率/时长声明处
├── compositions/    # 剧情：哪一段出现哪一层、镜头怎么推
└── viz/             # ★ 可视化组件库：({frame}) => JSX 的纯函数
```

- `viz/` 里**禁止** `useCurrentFrame`、禁止读全局状态、禁止 `Math.random`、禁止 CSS animation。组件只认传入的 `frame`，因此能单独放进 Storybook、静态页或任何按帧驱动的环境。
- 剧情只写在 `compositions/`。组件不知道自己是第几段。
- 数字、颜色、字体放 `theme.ts`；时间和物理量放 `motion.ts`。

## 3. 五步流程

1. **定时间轴**：先写 `TIMELINE` 数组（每段 `from/to` 帧 + `msFrom/msTo` 真实时间 + 标题/字幕）。慢放倍率**不写死**，由「段长 ÷ 真实时长」反算，见 `references/timeline-and-visual-method.md`。
2. **定标度**：选一个「1px ≈ 多少米」的比例，把关键锚点（云底、地面、受体顶端）写进 `LAYOUT`。所有几何都用这套锚点推，不许出现孤立的近似坐标。
3. **写几何**：`viz/geometry.ts` 里用固定 seed 的 `mulberry32` 生成通道/轮廓/粒子，模块加载时算一次，之后只读。
4. **写组件**：自下而上叠图层（底 → 中景 → 主体 → 氛围 → 全局效果 → HUD → 字幕），每层只负责一件事。
5. **渲染验收**：中间帧用 PNG，出片后用 ffprobe 校验 `yuv420p` / 帧数 / 时长，跑 `scripts/render-check.ps1`。

## 4. 工程规范（硬约束）

| 约束 | 做法 | 违反的后果 |
| --- | --- | --- |
| 30fps，时间以帧为单位 | `帧数 = 秒 × 30`，时长写帧 | 改时长时到处对不上 |
| 全帧确定性 | 随机量走固定 seed；不用 `Date.now`/`useState` | 多进程渲染跳帧、同帧两次渲染不同 |
| `interpolate` 必须 clamp | 显式 `extrapolateLeft/Right: 'clamp'` | 越界外插出 NaN 或瞬移 |
| 禁 CSS animation / transition | 全部由 `useCurrentFrame()` 派生 | 抓帧抓到未完成的过渡 |
| 缩放必须 ≥1 | 推镜从 1.0 起，外层铺不透明底色 | 缩放 <1 时边缘露出上一帧 |
| Composition 只在一处注册 | `Root.tsx` | 尺寸/帧率两处不一致 |
| 渲染参数只在 `remotion.config.ts` | 编码/画质/并发 | 每次参数不同，成片不可复现 |
| 中间帧用 PNG | `Config.setVideoImageFormat('png')` | JPEG 管线出 `yuvj420p` full-range，暗部被压掉一档 |

渲染命令（Windows）：

```powershell
npx remotion render <CompositionId> out/final.mp4 --concurrency=4
```

浏览器不要写死在命令里。不带 `--browser-executable` 时，Remotion 首次渲染会自己下载 **Chrome Headless Shell** 到 `node_modules/.remotion/`（约 250MB，仅首次），之后复用缓存。这样模板换机器、换平台都不用改路径。只有在**内网/离线**下载不通时，才临时加 `--browser-executable=<本机 chrome.exe>` 兜底。

## 5. 组件契约

| 组件类型 | 输入 | 职责 |
| --- | --- | --- |
| 背景层 | `frame` | 底色渐变、云/雾散射、光污染；事件型题材里这是唯一被事件驱动的光源 |
| 中景层 | `frame` | 地形/城市/器械剪影 + 镜像倒影；**底色必须画在 SVG 之前** |
| 主体层 | `frame` | 过程的骨架：`pathLength={1}` + `strokeDasharray` 做按弧长揭示，`pointAt(poly, progress)` 取「头」的位置 |
| 氛围层 | `frame` | 雨/雪/尘；同一 seed 的等长粒子，靠 `(offset + frame*speed) % 1` 循环 |
| 全局效果 | `frame` | 闪光/曝光/暗角；叠加量要压住，别把夜景冲成灰雾 |
| HUD | `frame` | 读数全部由 `motion.ts` 派生，数字用 `tabular-nums` 固定宽度不抖 |
| 字幕 | `frame` | 段尾淡出、段首淡入，**两个窗口不许重叠** |

亮度层次是最容易做错的一环：**主体在事件发生前必须是暗的**。先导通道一开始就画成纯白，后面的「重新点亮」就完全看不出来。

## 6. 验收清单

- [ ] `ffprobe`：`pix_fmt=yuv420p`、`nb_frames` 等于设计帧数、`duration` 等于设计时长
- [ ] 抽 5 帧看：起始态、过程 1/3、过程 2/3、事件峰值、收尾态；确认无重影、无边角残影、读数与画面一致
- [ ] 关掉 HUD 再看一遍：故事是否还成立
- [ ] 改一次时长/参数重渲，确认倍率与读数自动跟着变（证明没有硬编码）

## 7. 高频坑

1. `interpolate` 报 `inputRange must contain only numbers` → 十有八九是某个常量对象少了字段，传进去的是 `undefined`，报错信息指不到根因。先查 `LAYOUT` 的键。
2. 镜像倒影看不见 → 地面底色被画在了 SVG 之后，把倒影整片盖住。顺序必须是：底色 → SVG → 积水高光。
3. 文字重影 → ①headless 无 GPU 时 `ctx.shadow*` / `text-shadow` 会渲染成硬偏移副本，干脆不用，靠压暗背景保证可读性；②两段字幕同一位置交叉淡入淡出，改成段尾淡出、段首淡入。
4. 全屏白冲掉夜景 → 闪光叠加上限压到 12–16%，亮度主要交给场景自身被点亮（云底、轮廓光、地面积水）；否则整片泛灰。
5. 暗部糊死 → 中间帧用了 JPEG，转 TV range 时暗部掉一档。改 PNG 直出。
6. 缩放 <1 露边 → 推镜曲线从 1.0 起，别用 `sin` 在 0 附近来回穿 1。

## 8. 随附资产

- `assets/remotion-project/` —— 可跑通的骨架（由雷电样片抽象而来）。复制整个目录到目标位置，`npm i` 后 `npm run dev` 预览、`npm run render` 出片。换主题时只动 `motion.ts`（时间轴/标度）、`viz/geometry.ts`（形状）、`theme.ts`（配色）；`compositions/` 只调图层顺序与镜头。
- `references/remotion-conventions.md` —— Remotion API 细节、渲染参数、性能与调试。
- `references/timeline-and-visual-method.md` —— 时间轴设计、慢放反算、标度法、揭示动画、竖屏版式。
- `scripts/render-check.ps1` —— 渲染 + 强制校验成片参数（防止静默出 `yuvj420p`）。
- `scripts/install.ps1` —— 把本 skill 装进本机各 agent 的 skills 根目录（探测 Claude Code / `.agents` / 豆包等），可选 `-Project <路径>` 顺手生成一个装好依赖、跑通一帧的工程。用户问「怎么在别的 agent 里用上这个」时，直接给这条命令。

## 9. 换 agent 使用

skill 的发现机制就是 `SKILL.md` 的 frontmatter（`name` + `description`），所以移植只有一件事：把整个目录放到对方认的 skills 根目录下，名字保持 `remotion-science-viz`。不认 `SKILL.md` 的客户端（只吃单一规则文件的），在该规则文件里写一行指向本仓库的 `SKILL.md` 路径即可，不必复制内容。

依赖才是真正的门槛：对方机器要有 Node 18+、ffmpeg，且能连通 npm registry 与 `remotion.media`（首次下载 Headless Shell 约 131MB）。离线机器上必须预先放好浏览器并传 `--browser-executable`。