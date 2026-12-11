/** 视觉常量：颜色、字族、线宽 —— 与 motion.ts 分离，方便换皮肤 */

export const COLORS = {
  skyTop: '#01030a',
  skyMid: '#050d18',
  skyHorizon: '#0c1c2c',
  ground: '#02040a',

  boltCore: '#f2f8ff',
  boltBody: '#cfe4ff',
  boltGlow: '#6aa8ff',
  boltViolet: '#8f7bff',
  streamer: '#bfe8ff',

  hudText: '#dbe9ff',
  hudDim: 'rgba(219,233,255,0.45)',
  hudLine: 'rgba(140,190,255,0.28)',
  accent: '#6fe3ff',
  warn: '#ffcf6b',

  cityLight: 'rgba(255,206,140,0.85)',
} as const;

export const FONT_SANS = '"Microsoft YaHei", "Noto Sans SC", "PingFang SC", sans-serif';
export const FONT_MONO = '"Consolas", "JetBrains Mono", "SF Mono", monospace';

export const HUD = {
  pad: 64,
  labelSize: 26,
  valueSize: 92,
  unitSize: 30,
} as const;