import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {TIMELINE, clamp} from '../motion';
import {COLORS, FONT_SANS} from '../theme';

/** 字幕：每段独立淡入淡出并叠放，切换时自然交叉，不靠 setTimeout */
export const Caption: React.FC<{frame: number}> = ({frame}) => {
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {TIMELINE.map((s, i) => {
        // 淡入在段首、淡出在段尾，两段不重叠 —— 否则两句不同的字幕会在同一位置叠成重影
        const inStart = s.from + 1;
        const opacity = clamp(
          Math.min(
            interpolate(frame, [inStart, inStart + 6], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            interpolate(frame, [s.to - 5, s.to - 1], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          ),
        );
        if (opacity <= 0.001) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 64,
              top: 1440,
              width: 900,
              opacity,
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
              <div style={{width: 6, height: 46, background: COLORS.accent, borderRadius: 3}} />
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 54,
                  fontWeight: 700,
                  letterSpacing: 4,
                  color: '#ffffff',
                }}
              >
                {s.title}
              </div>
            </div>
            <div
              style={{
                marginTop: 16,
                marginLeft: 24,
                fontFamily: FONT_SANS,
                fontSize: 33,
                lineHeight: 1.5,
                letterSpacing: 1,
                color: 'rgba(226,238,255,0.88)',
              }}
            >
              {s.line}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};