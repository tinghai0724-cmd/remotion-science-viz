import React from 'react';
import {interpolate} from 'remotion';
import {LAYOUT, WIDTH, HEIGHT, flashAmount} from '../motion';

/** 铁塔剪影：锥形塔身 + X 形斜撑 + 塔尖，高度约 200m（与 1px≈1m 的标度一致） */
const TOWER = (() => {
  const levels = 5;
  const top = LAYOUT.towerTopY;
  const base = LAYOUT.horizonY;
  const hwAt = (y: number) => interpolate(y, [top, base], [5, 46], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const rows = Array.from({length: levels + 1}, (_, i) => {
    const y = top + ((base - top) * i) / levels;
    return {y, hw: hwAt(y)};
  });
  const legs: string[] = [
    rows.map((r) => `${LAYOUT.towerX - r.hw} ${r.y}`).join(' L '),
    rows.map((r) => `${LAYOUT.towerX + r.hw} ${r.y}`).join(' L '),
  ];
  const braces: string[] = [];
  for (let i = 0; i < levels; i++) {
    const a = rows[i];
    const b = rows[i + 1];
    braces.push(`M${LAYOUT.towerX - a.hw} ${a.y} L${LAYOUT.towerX + b.hw} ${b.y}`);
    braces.push(`M${LAYOUT.towerX + a.hw} ${a.y} L${LAYOUT.towerX - b.hw} ${b.y}`);
    braces.push(`M${LAYOUT.towerX - b.hw} ${b.y} L${LAYOUT.towerX + b.hw} ${b.y}`);
  }
  return {legs, braces, topY: top};
})();

export const Tower: React.FC<{frame: number}> = ({frame}) => {
  const flash = flashAmount(frame);
  const rim = interpolate(flash, [0, 1], [0.1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute'}}>
      <g strokeLinecap="round" fill="none">
        {TOWER.legs.map((d, i) => (
          <path key={`l${i}`} d={`M ${d}`} stroke="#010206" strokeWidth={5} />
        ))}
        {TOWER.braces.map((d, i) => (
          <path key={`b${i}`} d={d} stroke="#010206" strokeWidth={2} opacity={0.9} />
        ))}
        {/* 受光面：只在闪电亮起时出现一圈冷色描边，让塔从黑底上「浮」出来 */}
        {TOWER.legs.map((d, i) => (
          <path key={`r${i}`} d={`M ${d}`} stroke={`rgba(150,200,255,${0.12 + rim * 0.45})`} strokeWidth={1.3} />
        ))}
        <path
          d={`M${LAYOUT.towerX} ${TOWER.topY} L${LAYOUT.towerX} ${TOWER.topY - 26}`}
          stroke={`rgba(170,210,255,${0.2 + rim * 0.55})`}
          strokeWidth={1.6}
        />
      </g>
    </svg>
  );
};