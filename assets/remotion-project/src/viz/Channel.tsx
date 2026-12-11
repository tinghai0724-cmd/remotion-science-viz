import React from 'react';
import {interpolate} from 'remotion';
import {
  LAYOUT,
  WIDTH,
  HEIGHT,
  channelEnergy,
  flashAmount,
  leaderReveal,
  returnReveal,
  streamerReveal,
} from '../motion';
import {BRANCHES, RETURN, STREAMER_PATH, TRUNK, pointAt, toPath} from './geometry';

const TRUNK_D = toPath(TRUNK.pts);
const RETURN_D = toPath(RETURN.pts);

/**
 * 通道本体：一条主干 + 侧枝 + 迎面先导 + 回击。
 * 所有显隐都用 pathLength=1 的 dash 揭示，天然支持「一段段跳」的梯级感，
 * 且不依赖任何 state —— 同一帧号必然画出同一张图。
 */
export const Channel: React.FC<{frame: number}> = ({frame}) => {
  const leaderF = leaderReveal(frame);
  const streamerF = streamerReveal(frame);
  const returnF = returnReveal(frame);
  const energy = channelEnergy(frame);
  const flash = flashAmount(frame);
  const tip = pointAt(TRUNK, leaderF);
  const returnHead = returnF > 0 ? pointAt(RETURN, returnF) : null;
  const connected = frame >= 198;

  const halo = interpolate(flash, [0, 1], [0.34, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute'}}>
      <defs>
        <linearGradient id="channelStroke" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b9a8ff" />
          <stop offset="45%" stopColor="#9fd0ff" />
          <stop offset="100%" stopColor="#f2f8ff" />
        </linearGradient>
        <filter id="blurFar" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="blurMid" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <radialGradient id="tipGlow">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#cfe6ff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6aa8ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. 远处大气被电离后的整片辉光 */}
      <path
        d={TRUNK_D}
        pathLength={1}
        strokeDasharray={`${leaderF} 1`}
        stroke="#6aa8ff"
        strokeWidth={38}
        fill="none"
        filter="url(#blurFar)"
        opacity={0.16 * halo * energy + 0.12 * flash}
      />

      {/* 2. 侧枝：主干跳到哪、枝就亮到哪（先导阶段是「暗紫蓝」，不抢主体） */}
      {BRANCHES.map(({poly, at}, i) => {
        const reveal = Math.max(0, Math.min(1, (leaderF - at) / 0.05));
        if (reveal <= 0) return null;
        return (
          <g key={i} opacity={0.35 + 0.45 * flash}>
            <path
              d={toPath(poly.pts)}
              pathLength={1}
              strokeDasharray={`${reveal} 1`}
              stroke="#7ea9e6"
              strokeWidth={5}
              fill="none"
              filter="url(#blurMid)"
              opacity={0.4}
            />
            <path
              d={toPath(poly.pts)}
              pathLength={1}
              strokeDasharray={`${reveal} 1`}
              stroke="#a9c6ee"
              strokeWidth={1.1}
              fill="none"
              opacity={0.8}
            />
          </g>
        );
      })}

      {/* 3. 主干：先导阶段本身是黯淡的，真正的白是留给回击的 */}
      <path
        d={TRUNK_D}
        pathLength={1}
        strokeDasharray={`${leaderF} 1`}
        stroke="#5c8fd6"
        strokeWidth={11}
        fill="none"
        filter="url(#blurMid)"
        opacity={0.28 * halo}
      />
      <path
        d={TRUNK_D}
        pathLength={1}
        strokeDasharray={`${leaderF} 1`}
        stroke="url(#channelStroke)"
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
        opacity={0.72}
      />
      <path
        d={TRUNK_D}
        pathLength={1}
        strokeDasharray={`${leaderF} 1`}
        stroke="#a8c0e0"
        strokeWidth={0.8}
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />

      {/* 4. 先导头：真正在「往下伸手」的那一点 */}
      {leaderF > 0.01 && leaderF < 1 && (
        <g>
          <circle cx={tip.x} cy={tip.y} r={58} fill="url(#tipGlow)" opacity={0.55 * halo} />
          <circle cx={tip.x} cy={tip.y} r={5.5} fill="#ffffff" />
          <circle cx={tip.x} cy={tip.y} r={10} fill="none" stroke="#dcefff" strokeWidth={1.4} opacity={0.7} />
        </g>
      )}

      {/* 5. 迎面先导：地面尖端被感应后向上生长 */}
      {streamerF > 0.02 && (
        <g opacity={0.9}>
          <path
            d={STREAMER_PATH}
            pathLength={1}
            strokeDasharray={`${streamerF} 1`}
            stroke="#bfe8ff"
            strokeWidth={8}
            fill="none"
            filter="url(#blurMid)"
            opacity={0.5}
          />
          <path
            d={STREAMER_PATH}
            pathLength={1}
            strokeDasharray={`${streamerF} 1`}
            stroke="#effaff"
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 6. 接通瞬间：熔接点爆闪 */}
      {connected && (
        <circle
          cx={552}
          cy={LAYOUT.gapY}
          r={interpolate(frame, [198, 206, 220], [16, 70, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          fill="url(#tipGlow)"
          opacity={0.9}
        />
      )}

      {/* 7. 回击：沿整条通道自下而上重走一遍，这才是肉眼见到的那道亮线 */}
      {returnF > 0 && (
        <g>
          <path
            d={RETURN_D}
            pathLength={1}
            strokeDasharray={`${returnF} 1`}
            stroke="#bcd8ff"
            strokeWidth={32}
            fill="none"
            filter="url(#blurFar)"
            opacity={0.6 * (1 - returnF * 0.25)}
          />
          <path
            d={RETURN_D}
            pathLength={1}
            strokeDasharray={`${returnF} 1`}
            stroke="#ffffff"
            strokeWidth={9}
            fill="none"
            filter="url(#blurMid)"
          />
          <path
            d={RETURN_D}
            pathLength={1}
            strokeDasharray={`${returnF} 1`}
            stroke="#ffffff"
            strokeWidth={3.2}
            fill="none"
            strokeLinecap="round"
          />
          {returnHead && <circle cx={returnHead.x} cy={returnHead.y} r={22} fill="url(#tipGlow)" />}
        </g>
      )}
    </svg>
  );
};