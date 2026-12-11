import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {HEIGHT, WIDTH, cameraScale} from '../motion';
import {Caption, Channel, Flash, HUD, Rain, Sky, Skyline, Tower} from '../viz';

/**
 * 样片：梯级先导接近地面 → 回击向上（10s / 300f / 30fps）
 *
 * 图层顺序（下→上）：夜空 → 天际线/地面 → 铁塔 → 通道 → 雨 → 闪光 → HUD → 字幕 → 暗角
 * 只有「通道」和「闪光」随剧情变化，其余图层保持稳定，避免画面整体抖动。
 */
export const SteppedLeader: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = cameraScale(frame);

  return (
    <AbsoluteFill style={{backgroundColor: '#03050b'}}>
      {/* 镜头呼吸：始终 ≥1，外层底色兜底，不会露边 */}
      <AbsoluteFill style={{transform: `scale(${scale})`, transformOrigin: '52% 46%'}}>
        <Sky frame={frame} />
        <Skyline frame={frame} />
        <Tower frame={frame} />
        <Channel frame={frame} />
        <Rain frame={frame} />
      </AbsoluteFill>

      <Flash frame={frame} />

      {/* 暗角：把注意力压回通道 */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(78% 62% at 52% 44%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.55) 100%)',
          pointerEvents: 'none',
        }}
      />

      <HUD frame={frame} />
      <Caption frame={frame} />

      {/* 安全区参考线：仅开发期开启，成片里保持关闭 */}
      {process.env.REMOTION_SAFE_MARGIN === '1' ? (
        <div
          style={{
            position: 'absolute',
            left: 48,
            right: 48,
            top: 48,
            bottom: 48,
            border: '1px dashed rgba(255,255,255,0.25)',
            width: WIDTH - 96,
            height: HEIGHT - 96,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};