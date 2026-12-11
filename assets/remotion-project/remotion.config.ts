import {Config} from '@remotion/cli/config';

// 渲染规范（与 claude-remotion-skill 的工程约定一致）
// 1) 一律 30fps，时间以「帧」为唯一单位，帧数 = 秒 × 30
// 2) 全帧确定性：不使用 Math.random / Date.now / CSS animation，所有状态由帧号推导
// 3) 中间帧用 PNG：JPEG 会带来 full-range(yuvj420p) 与色阶压缩问题，PNG 直出 yuv420p/tv 更干净
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setConcurrency(4);
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');