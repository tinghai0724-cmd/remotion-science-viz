/**
 * geometry.ts —— 纯几何数据层：闪电通道、分支、雨丝、天际线。
 * 全部在模块加载时用固定 seed 算一次，之后只被读取，不做任何运行时随机。
 */
import {LAYOUT} from '../motion';
import {rng} from './seed';

export type Pt = {x: number; y: number};
export type Poly = {pts: Pt[]; cum: number[]; total: number};

export const toPoly = (pts: Pt[]): Poly => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    cum.push(cum[i - 1] + Math.hypot(dx, dy));
  }
  return {pts, cum, total: cum[cum.length - 1]};
};

/** 按弧长比例取点 —— 用来放「先导头」的亮点 */
export const pointAt = (poly: Poly, f: number): Pt => {
  const target = Math.max(0, Math.min(1, f)) * poly.total;
  let i = 1;
  while (i < poly.cum.length - 1 && poly.cum[i] < target) i++;
  const seg = poly.cum[i] - poly.cum[i - 1] || 1;
  const t = (target - poly.cum[i - 1]) / seg;
  return {
    x: poly.pts[i - 1].x + (poly.pts[i].x - poly.pts[i - 1].x) * t,
    y: poly.pts[i - 1].y + (poly.pts[i].y - poly.pts[i - 1].y) * t,
  };
};

export const toPath = (pts: Pt[]) =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

const START: Pt = {x: 470, y: LAYOUT.cloudBaseY};
const END: Pt = {x: 552, y: LAYOUT.gapY};

const buildTrunk = (): Pt[] => {
  const r = rng(20261211);
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  const p3 = r() * Math.PI * 2;
  const n = 34;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const envelope = Math.sin(Math.PI * t); // 端点不动，中段摆动
    const x =
      START.x +
      (END.x - START.x) * t +
      30 * Math.sin(t * Math.PI * 2.1 + p1) * envelope +
      15 * Math.sin(t * Math.PI * 5.7 + p2) * envelope +
      6 * Math.sin(t * Math.PI * 11.3 + p3) * envelope;
    const y = START.y + (END.y - START.y) * t + 4 * (r() - 0.5);
    pts.push({x, y});
  }
  pts[0] = {...START};
  pts[n] = {...END};
  return pts;
};

export const TRUNK: Poly = toPoly(buildTrunk());

/** 通道上的侧枝：从主干某点向外斜下伸出，逐段变细变暗 */
const buildBranches = () => {
  const r = rng(777001);
  const attach = [7, 11, 15, 19, 24, 28];
  return attach.map((idx, bi) => {
    const base = TRUNK.pts[idx];
    const dir = (r() > 0.5 ? 1 : -1) * (0.55 + r() * 0.5); // 向右/左斜下
    let cx = base.x;
    let cy = base.y;
    const pts: Pt[] = [{x: cx, y: cy}];
    const steps = 3 + Math.floor(r() * 2);
    for (let i = 0; i < steps; i++) {
      const len = (22 + r() * 18) * (1 - i * 0.2);
      const ang = Math.PI / 2 + dir + (r() - 0.5) * 0.6;
      cx += Math.cos(ang) * len;
      cy += Math.sin(ang) * len;
      pts.push({x: cx, y: cy});
    }
    return {poly: toPoly(pts), at: idx / TRUNK.pts.length, seedIdx: bi};
  });
};

export const BRANCHES = buildBranches();

/** 回击：从塔尖出发，向上穿过缺口，沿整条通道爬到云底 */
export const RETURN: Poly = toPoly([
  {x: LAYOUT.towerX, y: LAYOUT.towerTopY},
  ...TRUNK.pts.slice().reverse(),
]);

/** 迎面先导：从塔尖向上生长的短枝，高度按 50m 缺口归一 */
const buildStreamer = (): Pt[] => {
  const r = rng(90211);
  const pts: Pt[] = [{x: LAYOUT.towerX, y: LAYOUT.towerTopY}];
  const h = LAYOUT.towerTopY - LAYOUT.gapY; // 50px = 50m
  let x = LAYOUT.towerX;
  let y = LAYOUT.towerTopY;
  for (let i = 1; i <= 5; i++) {
    x += (r() - 0.5) * 9;
    y -= h / 5;
    pts.push({x, y});
  }
  return pts;
};

export const STREAMER = buildStreamer();

export const STREAMER_PATH = toPath(STREAMER);

/** 雨：等长、等间距不是错，物理上就是长曝光拖成的雨丝 */
export const RAIN = Array.from({length: 120}, (_, i) => {
  const r = rng(3300 + i);
  return {
    x: r() * 1180 - 50,
    offset: r(),
    speed: 0.55 + r() * 0.75,
    len: 46 + r() * 54,
    op: 0.1 + r() * 0.22,
    width: r() > 0.85 ? 2 : 1.2,
  };
});

/** 天际线：底部对齐地平线，高度/宽度确定但看起来杂乱 */
export const SKYLINE = (() => {
  const r = rng(51);
  const out: {x: number; w: number; h: number; lights: {x: number; y: number}[]}[] = [];
  let x = -30;
  while (x < 1110) {
    const w = 26 + r() * 62;
    const h = 30 + r() * 92;
    const lights: {x: number; y: number}[] = [];
    const cols = Math.max(1, Math.floor(w / 20));
    const rows = Math.max(1, Math.floor(h / 26));
    for (let c = 0; c < cols; c++) {
      for (let q = 0; q < rows; q++) {
        if (r() > 0.72) lights.push({x: 9 + c * 20, y: 12 + q * 26});
      }
    }
    out.push({x, w, h, lights});
    x += w + 4 + r() * 16;
  }
  return out;
})();