import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {HEIGHT, LAYOUT, WIDTH, flashAmount} from '../motion';
import {COLORS} from '../theme';

/** 夜空：压得很深的底色 + 只在闪电时被点亮的云底 + 贴地平线的一层暖光污染 */
export const Sky: React.FC<{frame: number}> = ({frame}) => {
  const flash = flashAmount(frame);
  const cloudLight = interpolate(flash, [0, 1], [0.05, 0.46], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, ${COLORS.skyTop} 0%, #050c17 38%, ${COLORS.skyMid} 62%, ${COLORS.skyHorizon} 88%, #0a1a2a 100%)`,
        }}
      />
      {/* 云底散射：闪电从下方把云照亮，这是整片天空唯一的动态光源 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(62% 34% at 54% 26%, rgba(150,180,255,${cloudLight}) 0%, rgba(90,120,200,${cloudLight * 0.42}) 34%, rgba(0,0,0,0) 68%)`,
        }}
      />
      {/* 城市光污染 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(78% 22% at 50% ${(LAYOUT.horizonY / HEIGHT) * 100}%, rgba(255,166,96,0.10) 0%, rgba(255,140,80,0.03) 46%, rgba(0,0,0,0) 74%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(1.6px 1.6px at 18% 10%, rgba(200,220,255,0.45) 0%, rgba(0,0,0,0) 100%), radial-gradient(1.4px 1.4px at 73% 7%, rgba(200,220,255,0.3) 0%, rgba(0,0,0,0) 100%), radial-gradient(1px 1px at 41% 16%, rgba(200,220,255,0.35) 0%, rgba(0,0,0,0) 100%), radial-gradient(1px 1px at 88% 19%, rgba(200,220,255,0.25) 0%, rgba(0,0,0,0) 100%)',
          opacity: Math.max(0, 1 - flash * 2),
        }}
      />
      <div style={{position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT}} />
    </AbsoluteFill>
  );
};