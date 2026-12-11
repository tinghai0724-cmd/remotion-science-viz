import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {flashAmount} from '../motion';

/** 曝光级闪光：全屏提亮 + 边缘更强的光学溢光，衰减由 flashAmount 的指数包络决定 */
export const Flash: React.FC<{frame: number}> = ({frame}) => {
  const a = flashAmount(frame);
  // 白场刻意压得很低：闪电的「亮」主要靠场景自身被点亮（云底/塔身/地面），
  // 全屏白只做一瞬的曝光溢出，否则画面会整片泛灰、丢掉夜感。
  const white = interpolate(a, [0, 1], [0, 0.14], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{backgroundColor: `rgba(226,240,255,${white})`}} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 52% 52%, rgba(150,195,255,0) 34%, rgba(160,205,255,${a * 0.16}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};