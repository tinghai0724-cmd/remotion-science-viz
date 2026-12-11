# Remotion 工程约定与 API 速查

目录
1. 安装与版本
2. Composition 注册
3. 帧与时间 API
4. 渲染 CLI
5. 参数化与其他 Composition 复用
6. 性能与调试
7. Windows 特有问题

## 1. 安装与版本

```powershell
npm i remotion @remotion/cli react react-dom
npm i -D typescript @types/react @types/react-dom @types/node
```

四个包版本要对齐（`remotion` 与 `@remotion/cli` 同版本）。不要用 `create-video` 交互式脚手架（在选择器里会卡住自动化），直接建目录手写 `package.json` 更快。

`tsconfig.json` 关键项：`"jsx": "react-jsx"`、`"moduleResolution": "Bundler"`、`"strict": true`。注意：`remotion render` 用 esbuild 打包，**不做类型检查**，类型错误要到运行时才炸；改完代码顺手 `npx tsc --noEmit`。

## 2. Composition 注册

```tsx
<Composition
  id="SteppedLeader"          // 渲染命令用这个 id
  component={SteppedLeader}
  durationInFrames={300}      // 帧，不是秒
  fps={30}
  width={1080}
  height={1920}
/>
```

尺寸/帧率/时长只在这里声明一次，别在组件里再写一遍。入口固定 `src/index.ts`：

```ts
import {registerRoot} from 'remotion';
registerRoot(RemotionRoot);
```

## 3. 帧与时间 API

| API | 用途 | 注意 |
| --- | --- | --- |
| `useCurrentFrame()` | 当前帧号，从 0 开始 | 唯一的时间来源 |
| `useVideoConfig()` | `fps / width / height / durationInFrames` | 不要在组件里硬编码尺寸 |
| `interpolate(v, inRange, outRange, {extrapolateLeft, extrapolateRight})` | 线性映射 | **必须**写 `'clamp'`，否则越界外插 |
| `spring({frame, fps, config})` | 物理缓动 | 结果要 `clamp`，长尾可能超过 1 |
| `<Sequence from={} durationInFrames={}>` | 时间窗口内挂载子组件 | 子组件的 `useCurrentFrame()` 从 0 重新计数 |
| `<Series>` | 顺序排布多个 Sequence | 适合分镜列表 |
| `delayRender()` / `continueRender()` | 等待异步资源（字体、图片） | 不处理会导致首帧字体闪烁 |
| `staticFile('x.png')` | 引用 `public/` 内资源 | 只用绝对 URL 会破坏离线渲染 |

本项目**不用** `Sequence`，改用 `TIMELINE` 数组 + 纯函数查表，原因是同一帧上多层要各自算进度（先导、回击、闪光并行），用 Sequence 反而要把时间轴拆碎。

## 4. 渲染 CLI

| 命令 | 用途 |
| --- | --- |
| `npx remotion studio` | 本地预览，可逐帧拖时间轴 |
| `npx remotion still <id> out/x.png --frame=200` | 渲染单帧，改视觉时先用它，秒级反馈 |
| `npx remotion render <id> out/x.mp4` | 出片 |
| `npx remotion compositions` | 列出所有 composition 与时长 |

常用参数：

- 浏览器：**默认不传任何 flag**。Remotion 首次渲染会自动下载 `chrome-headless-shell` 到 `node_modules/.remotion/`（本机实测 `158.0.8127.2-remotion-v3`，约 250MB），之后命中缓存。只有离线/内网下载失败时才加 `--browser-executable="...chrome.exe"` 兜底；不要在脚本里写死路径。
- `--concurrency=4`：并发标签页数。1080×1920 用 4 合适；2160×3840 降到 2，否则爆内存。
- `--crf=18` / `--pixel-format=yuv420p` / `--codec=h264`：放 `remotion.config.ts` 里，别放命令行。
- `--frames=0-59`：只渲染一段，调动画时用。
- `--props='{"x":1}'`：外部注入参数，见下节。

**中间帧格式**决定色彩范围：`Config.setVideoImageFormat('jpeg')` 会得到 `yuvj420p`（full range），想再转 TV range 就会压暗部；`'png'` 直出 `yuv420p`，暗部干净。PNG 慢一些，但 300 帧的量级完全可以接受。

## 5. 参数化与其他 Composition 复用

```tsx
<Composition id="X" component={X} defaultProps={{city: 'guangzhou'}} ... />
```

命令行覆盖：`--props='{"city":"shanghai"}'`。组件里用 `props` 接收，不要读模块级可变变量——并发渲染时模块共享，会串味。

同一套 viz 组件做多个 Composition 是这套方法论的主要收益：换个 `TIMELINE` 和 `props` 就是另一条片子。

## 6. 性能与调试

- **SVG filter 很贵**：`feGaussianBlur` 每帧重算。一个画面里控制在 2–3 个，半径别超过 20；能用一个 `filter` 复用的别建多个。
- **元素数量**：逐帧重建 100–200 个 `<line>` 没问题（React diff 很快）；上千个就改用 canvas 或做静态缓存。
- **报错定位**：`remotion render` 的报错栈会指到打包后的行号，实际报错前面通常有一段 `at src/xxx.tsx:NN` 的可读帧，从那行往下读。
- **静帧比对**：改视觉时用 `still` 出图 + 图像工具看像素值，比凭感觉判断「是不是太亮」可靠得多（暗部 8,12,18 和 20,26,40 是两种气质）。
- **不要用 `useState` 做动画**：状态更新与帧不同步，渲染时可能少一帧或多一帧。

## 7. Windows 特有问题

- `npx` 在 PowerShell 里可能需要写 `npx.cmd`。
- 带空格的路径（`Program Files`）一定要双引号包住（仅当自己传 `--browser-executable=` 时才需要）。
- 中文字体直接用系统字体名：`"Microsoft YaHei"`；要更精细的字重可用已安装的 `Noto Sans SC` / `Noto Serif SC`。
- `ffprobe` 若不在 PATH，用 `winget` 装 `Gyan.FFmpeg` 后通常在 `C:\Program Files\WinGet\Links\`。
- 中文文件名在 ffmpeg 参数里容易出问题，输出统一用英文名。