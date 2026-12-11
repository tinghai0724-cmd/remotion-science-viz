import React from 'react';
import {AbsoluteFill} from 'remotion';
import {HEIGHT, WIDTH, clamp} from '../motion';
import {RAIN} from './geometry';

/** 雨丝：长曝光拖出等长的亮线，落在深色底上只做氛围，不抢主体 */
export const Rain: React.FC<{frame: number}> = ({frame}) => {
  return (
    <AbsoluteFill>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute'}}>
        {RAIN.map((d, i) => {
          const travel = ((d.offset + (frame * d.speed) / 90) % 1 + 1) % 1;
          const y = -120 + travel * (HEIGHT + 240);
          // 近处（靠下）雨丝更亮更长，制造纵深；落到地面以下的部分压暗，避免拖成长刮痕
          const depth = clamp(y / HEIGHT);
          const below = y > 1221 ? 0.45 : 1;
          return (
            <line
              key={i}
              x1={d.x}
              y1={y}
              x2={d.x - 6 - depth * 4}
              y2={y - d.len * (0.7 + depth * 0.5)}
              stroke="#a9c6f5"
              strokeWidth={d.width * 0.9}
              strokeLinecap="round"
              opacity={d.op * (0.22 + depth * 0.5) * below}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};