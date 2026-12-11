import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {
  DURATION_IN_FRAMES,
  TIMELINE,
  clamp,
  distanceToGround,
  flashAmount,
  formatSlow,
  frameSerial,
  realTimeMs,
  slowFactor,
} from '../motion';
import {COLORS, FONT_MONO, FONT_SANS, HUD as H} from '../theme';

const Row: React.FC<{label: string; children: React.ReactNode}> = ({label, children}) => (
  <div style={{marginTop: 18}}>
    <div style={{fontFamily: FONT_SANS, fontSize: H.labelSize, letterSpacing: 3, color: COLORS.hudDim}}>{label}</div>
    <div style={{display: 'flex', alignItems: 'baseline', marginTop: 6}}>{children}</div>
  </div>
);

const Big: React.FC<{value: string; unit?: string; color?: string; size?: number}> = ({
  value,
  unit,
  color = COLORS.hudText,
  size = H.valueSize,
}) => (
  <div style={{display: 'flex', alignItems: 'baseline'}}>
    <span
      style={{
        fontFamily: FONT_MONO,
        fontSize: size,
        fontWeight: 600,
        lineHeight: 1,
        color,
        fontVariantNumeric: 'tabular-nums',
        minWidth: size * 2.6,
        letterSpacing: -2,
      }}
    >
      {value}
    </span>
    {unit ? (
      <span style={{fontFamily: FONT_MONO, fontSize: H.unitSize, color: COLORS.hudDim, marginLeft: 10}}>{unit}</span>
    ) : null}
  </div>
);

/** 高速摄影机式 HUD：真实时间 / 慢放倍率 / 距地面 / 帧号，全部由帧号反推，不写死 */
export const HUD: React.FC<{frame: number}> = ({frame}) => {
  const ms = realTimeMs(frame);
  const slow = slowFactor(frame);
  const dist = distanceToGround(frame);
  const flash = flashAmount(frame);
  const segIndex = Math.max(0, TIMELINE.findIndex((s) => frame < s.to));
  const seg = TIMELINE[segIndex === -1 ? TIMELINE.length - 1 : segIndex];
  const appear = interpolate(frame, [0, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ink = `rgba(219,233,255,${0.55 + flash * 0.45})`;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: H.pad, top: 96, width: 470, opacity: appear}}>
        {/* 角标：诚实标注这是重演，不是实拍素材 */}
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 22,
              letterSpacing: 2,
              color: COLORS.accent,
              border: `1px solid ${COLORS.hudLine}`,
              borderRadius: 4,
              padding: '6px 12px',
            }}
          >
            参数化重演
          </div>
          <div style={{fontFamily: FONT_MONO, fontSize: 22, color: COLORS.hudDim, letterSpacing: 2}}>
            STEP {String(Math.min(6, segIndex + 1)).padStart(2, '0')}/06
          </div>
        </div>

        <Row label="真实时间">
          <Big value={ms.toFixed(2)} unit="ms" color={ink} />
        </Row>
        <Row label="慢放">
          <Big value={formatSlow(slow)} color={COLORS.warn} size={64} />
        </Row>
        <Row label="距地面">
          <Big value={String(dist)} unit="m" color={ink} size={64} />
        </Row>

        <div
          style={{
            marginTop: 26,
            fontFamily: FONT_MONO,
            fontSize: 22,
            letterSpacing: 1.5,
            color: COLORS.hudDim,
            display: 'flex',
            gap: 22,
          }}
        >
          <span>FRAME {String(frame).padStart(3, '0')}</span>
          <span style={{color: 'rgba(219,233,255,0.28)'}}>|</span>
          <span>{frameSerial(frame)}</span>
        </div>
      </div>

      {/* 进度条：10 秒的时间轴，输出端一眼能看出当前在第几段 */}
      <div style={{position: 'absolute', left: H.pad, right: H.pad, bottom: 54}}>
        <div style={{height: 2, background: 'rgba(140,190,255,0.16)', position: 'relative'}}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: 2,
              width: `${clamp(frame / DURATION_IN_FRAMES) * 100}%`,
              background: COLORS.accent,
              opacity: 0.85,
            }}
          />
        </div>
        <div
          style={{
            marginTop: 12,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: FONT_MONO,
            fontSize: 18,
            letterSpacing: 1,
            color: COLORS.hudDim,
          }}
        >
          <span>{seg.title}</span>
          <span>{(frame / 30).toFixed(2)}s / 10.00s</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};