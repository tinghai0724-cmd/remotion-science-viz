import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {HEIGHT, LAYOUT, WIDTH, flashAmount} from '../motion';
import {COLORS} from '../theme';
import {SKYLINE} from './geometry';

/**
 * 城市天际线与湿地面。
 * 图层顺序很关键：地面底色 → 建筑与镜像倒影 → 地面积水高光，倒影必须压在底色之上才看得见。
 * 天际线的「点阵窗 + 镜像倒影」也是判断原片为程序化渲染的证据之一，这里刻意沿用同一套语言。
 */
export const Skyline: React.FC<{frame: number}> = ({frame}) => {
  const flash = flashAmount(frame);
  const rimLight = interpolate(flash, [0, 1], [0, 0.9], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const baseY = LAYOUT.horizonY;

  return (
    <AbsoluteFill>
      {/* 1. 湿沥青底色 */}
      <AbsoluteFill
        style={{
          top: baseY,
          height: HEIGHT - baseY,
          background: `linear-gradient(180deg, #08111d 0%, #04070d 24%, ${COLORS.ground} 66%, #000205 100%)`,
        }}
      />

      {/* 2. 建筑 + 倒影 + 地平线 */}
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute'}}>
        <defs>
          <linearGradient id="reflectionFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id="reflectionMask">
            <rect x="0" y={baseY} width={WIDTH} height={HEIGHT - baseY} fill="url(#reflectionFade)" />
          </mask>
        </defs>

        <g>
          {SKYLINE.map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={baseY - b.h} width={b.w} height={b.h} fill="#04070d" />
              <rect
                x={b.x}
                y={baseY - b.h}
                width={b.w}
                height={1.2}
                fill={`rgba(150,190,255,${0.18 + rimLight * 0.55})`}
              />
              {b.lights.map((l, k) => (
                <rect
                  key={k}
                  x={b.x + l.x}
                  y={baseY - b.h + l.y}
                  width={4}
                  height={6}
                  fill={COLORS.cityLight}
                  opacity={0.4 + rimLight * 0.2}
                />
              ))}
            </g>
          ))}
        </g>

        {/* 镜像倒影：同一组矩形绕地平线翻转，靠遮罩淡出 */}
        <g mask="url(#reflectionMask)" transform={`translate(0 ${baseY * 2}) scale(1 -1)`}>
          {SKYLINE.map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={baseY - b.h} width={b.w} height={b.h} fill="#070d16" />
              {b.lights.map((l, k) => (
                <rect key={k} x={b.x + l.x} y={baseY - b.h + l.y} width={4} height={8} fill={COLORS.cityLight} opacity={0.35} />
              ))}
            </g>
          ))}
        </g>

        <rect x="0" y={baseY - 1.5} width={WIDTH} height={3} fill={`rgba(130,180,255,${0.12 + rimLight * 0.4})`} />
      </svg>

      {/* 3. 积水高光：塔基附近的一层反光，闪电亮起时被同步点亮 */}
      <AbsoluteFill
        style={{
          top: baseY,
          height: HEIGHT - baseY,
          background: `radial-gradient(34% 26% at 52% 0%, rgba(150,195,255,${0.05 + rimLight * 0.22}) 0%, rgba(0,0,0,0) 74%)`,
        }}
      />
      <AbsoluteFill
        style={{
          top: baseY,
          height: HEIGHT - baseY,
          background: `linear-gradient(180deg, rgba(10,20,34,${0.05 + rimLight * 0.1}) 0%, rgba(0,0,0,0) 60%)`,
        }}
      />
    </AbsoluteFill>
  );
};