/**
 * 科学可视化组件库（独立于 Remotion 的工程壳）
 *
 * 约定：每个组件都是「纯函数」——只接收 frame（或由 frame 派生的进度），
 * 不内部读时间、不用随机数、不用 CSS animation，因此可以单独在 Storybook、
 * 静态页或任意 canvas/DOM 环境里复现同一帧。
 */
export {Sky} from './Sky';
export {Skyline} from './Skyline';
export {Tower} from './Tower';
export {Rain} from './Rain';
export {Channel} from './Channel';
export {Flash} from './Flash';
export {HUD} from './HUD';
export {Caption} from './Caption';
export {
  TRUNK,
  RETURN,
  BRANCHES,
  STREAMER,
  RAIN,
  SKYLINE,
  pointAt,
  toPath,
  toPoly,
} from './geometry';
export type {Pt, Poly} from './geometry';
export {rng} from './seed';