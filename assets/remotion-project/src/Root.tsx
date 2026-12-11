import React from 'react';
import {Composition} from 'remotion';
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from './motion';
import {SteppedLeader} from './compositions/SteppedLeader';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SteppedLeader"
        component={SteppedLeader}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};