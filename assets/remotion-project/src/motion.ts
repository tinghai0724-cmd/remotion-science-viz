/**
 * motion.ts —— 全片唯一的「时间与物理」真相源。
 *
 * 设计原则：
 *  - 不含 React、不含副作用、不在模块内读时间，纯函数输入帧号输出状态。
 *  - 视觉组件只接收「秒」或「进度」，不自己算时间轴。
 *  - 慢放倍率不是写死的标签，而是由「画面时长 / 真实时长」反算，保证 HUD 与节奏自洽。
 */

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_IN_FRAMES = 300; // 10.0s

/** 逻辑画布上的关键锚点（1px ≈ 1m，塔高约 200m） */
export const LAYOUT = {
  cloudBaseY: 300,
  horizonY: 1221,
  groundY: 1221,
  towerX: 558,
  towerTopY: 1014,
  gapY: 964, // 先导头停在塔尖上方 50px = 50m
} as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** 把 0..1 切成 n 级台阶，每级内部再平滑一次 —— 梯级先导的「跳」从这里来 */
export const stepped = (p: number, steps: number, ease = 0.55) => {
  const scaled = clamp(p) * steps;
  const i = Math.floor(scaled);
  const local = clamp((scaled - i) / ease);
  return clamp((i + smoothstep(local)) / steps);
};

export type Segment = {
  from: number;
  to: number;
  msFrom: number;
  msTo: number;
  title: string;
  line: string;
};

/** 六段时间轴：每段的真实时长决定了「慢放倍率」 */
export const TIMELINE: Segment[] = [
  {from: 0, to: 24, msFrom: 0, msTo: 0, title: '雷雨夜', line: '云底到地面约 1 公里'},
  {from: 24, to: 156, msFrom: 0, msTo: 11, title: '梯级先导', line: '带电通道一段段下探，每级约 50 米'},
  {from: 156, to: 192, msFrom: 11, msTo: 11.06, title: '末级', line: '离地面只剩最后一个间隙'},
  {from: 192, to: 204, msFrom: 11.06, msTo: 11.14, title: '接通', line: '地面被感应出迎面先导，向上伸手'},
  {from: 204, to: 264, msFrom: 11.14, msTo: 11.24, title: '回击', line: '电流从地面向上涌，这才是你看到的亮线'},
  {from: 264, to: 300, msFrom: 11.24, msTo: 11.24, title: '余辉', line: '所以你看到的闪电，是从地面往上打的'},
];

const segmentAt = (frame: number): Segment => {
  for (const s of TIMELINE) if (frame < s.to) return s;
  return TIMELINE[TIMELINE.length - 1];
};

/** 该帧对应的「真实时间」，单位毫秒 */
export const realTimeMs = (frame: number): number => {
  const s = segmentAt(frame);
  const span = Math.max(1, s.to - s.from);
  return lerp(s.msFrom, s.msTo, clamp((frame - s.from) / span));
};

/** 慢放倍率：由段长与真实时长反算，不写死 */
export const slowFactor = (frame: number): number => {
  const s = segmentAt(frame);
  const deltaMs = s.msTo - s.msFrom;
  if (deltaMs <= 0) return NaN;
  return ((s.to - s.from) / FPS) * 1000 / deltaMs;
};

export const formatSlow = (factor: number): string => {
  if (!isFinite(factor)) return '冻结';
  const f = Math.round(factor);
  if (f >= 10000) return `×${(f / 10000).toFixed(f % 10000 === 0 ? 0 : 1)}万`;
  if (f >= 1000) return `×${(f / 1000).toFixed(f % 1000 === 0 ? 0 : 1)}千`;
  return `×${f}`;
};

/** 先导通道的揭示进度（0 = 云底，1 = 缺口点） */
export const leaderReveal = (frame: number): number => {
  if (frame <= 24) return 0;
  if (frame <= 156) return stepped((frame - 24) / (156 - 24), 6) * 0.86;
  if (frame <= 192) return lerp(0.86, 0.985, stepped((frame - 156) / (192 - 156), 1, 0.9));
  if (frame <= 200) return lerp(0.985, 1, smoothstep((frame - 192) / 8));
  return 1;
};

/** 迎面先导（塔尖向上伸手）的进度 */
export const streamerReveal = (frame: number): number => {
  if (frame <= 186) return 0;
  return smoothstep((frame - 186) / 14);
};

/** 回击：沿同一条通道自下而上重走一遍 */
export const returnReveal = (frame: number): number => {
  if (frame <= 204) return 0;
  return smoothstep((frame - 204) / 60);
};

/** 闪光包络：主闪 + 三次余闪，指数衰减叠加 */
const pulse = (frame: number, at: number, amp: number, tau: number) => {
  const d = frame - at;
  return d < 0 ? 0 : amp * Math.exp(-d / tau);
};

export const flashAmount = (frame: number): number =>
  clamp(pulse(frame, 200, 0.85, 4) + pulse(frame, 207, 0.38, 3.5) + pulse(frame, 222, 0.2, 6) + pulse(frame, 240, 0.12, 8));

/** 通道亮度包络：接通瞬间点亮，之后缓慢回落 */
export const channelEnergy = (frame: number): number => {
  if (frame < 196) return 0.25 + 0.75 * clamp(leaderReveal(frame) / 0.86) * 0.35;
  return clamp(0.55 + 0.45 * Math.exp(-(frame - 196) / 30));
};

/** 距地面距离（米），随先导头下探而减小，接通后归零 */
export const distanceToGround = (frame: number): number => {
  if (frame >= 198) return 0; // 已接通
  const p = leaderReveal(frame);
  const y = lerp(LAYOUT.cloudBaseY, LAYOUT.gapY, p);
  return Math.max(0, Math.round(LAYOUT.groundY - y));
};

/** 镜头呼吸 + 缓推：从 1.0 推到 1.2，全程 ≥1，避免缩放小于 1 时露边 */
export const cameraScale = (frame: number): number => {
  const breath = 0.006 * Math.sin((frame / FPS) * 0.9);
  if (frame < 24) return 1;
  if (frame < 156) return lerp(1, 1.14, smoothstep((frame - 24) / 132)) + breath;
  if (frame < 264) return lerp(1.14, 1.2, smoothstep((frame - 156) / 108)) + breath;
  return lerp(1.2, 1.12, smoothstep((frame - 264) / 36)) + breath;
};

/** 帧号流水（模仿高速摄影机的计数） */
export const frameSerial = (frame: number): string => String(16000 + Math.round(frame * 31.4)).padStart(7, '0');