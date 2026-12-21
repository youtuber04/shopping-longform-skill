import {Config} from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// 로컬 렌더 전용. remotion lambda / cloud 사용 금지.
Config.setChromiumOpenGlRenderer("angle"); // 3D(Three.js) 장면 렌더용
