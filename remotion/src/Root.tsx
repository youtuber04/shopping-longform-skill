import React from "react";
import {AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import props from "./props.json";
import {Props, Scene} from "./types";
import {LAYOUTS} from "./layouts/Layouts";
import {Badge, Caption} from "./parts";
import {isDark} from "./theme";

const P = props as unknown as Props;
const FPS = P.fps || 30;
const frames = (s: Scene) => Math.max(1, Math.round((s.dur || 2) * FPS));

// 장면 사이 짧은 흰 번쩍임 없이, 4프레임 밀어내기 전환
const SceneView: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const L = LAYOUTS[s.layout] || LAYOUTS.footage;
  const {durationInFrames} = useVideoConfig();
  const o = interpolate(f, [0, 4], [0.6, 1], {extrapolateRight: "clamp"});
  // 기존 hf203.mp4 등의 HyperFrames 소스도 고정 구도로 재생한다.
  const still = s.layout === "vs" || s.fixedFrame === true ||
    (s.layout === "footage" && [s.media, s.media2].some(src =>
      /(?:^|[\\/])(?:hf(?:\d|[-_.])|hyperframes(?:[\\/_.-]|$))/i.test(src || "")));
  const k = still ? 1 : interpolate(f, [0, durationInFrames], [1.0, 1.045]);
  const dx = still ? 0 : interpolate(f, [0, durationInFrames], [0, s.id && Number(s.id) % 2 ? -14 : 14]);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{transform: `scale(${k}) translateX(${dx}px)`}}>
        <L s={still ? {...s, fixedFrame: true} : s} />
      </AbsoluteFill>
      {/* 흐르는 빛: 단색 배경 카드 장면도 화면이 계속 바뀌게(정지 화면 0 관문) */}
      {["title", "vs", "summary", "cons", "cta", "price"].includes(s.layout) ? (
        <AbsoluteFill style={{pointerEvents: "none", mixBlendMode: isDark(s.bg || (s.layout === "summary" || s.layout === "cta" ? "black" : "white")) ? "soft-light" : "multiply"}}>
          {/* 어두운 배경 = 흰 빛(soft-light), 밝은 배경 = 옅은 파란 빛(multiply) — 흰 배경에선 흰 빛이 안 보여 멈춤으로 잡혔음 */}
          <div style={{position: "absolute", top: -200, width: 1100, height: 1500, left: interpolate(f, [0, durationInFrames], [-900, 1900]), background: isDark(s.bg || (s.layout === "summary" || s.layout === "cta" ? "black" : "white")) ? "radial-gradient(closest-side, rgba(255,255,255,0.55), rgba(255,255,255,0))" : "radial-gradient(closest-side, rgba(120,160,255,0.22), rgba(120,160,255,0))", transform: "rotate(18deg)"}} />
        </AbsoluteFill>
      ) : null}
      <Badge badge={s.badge} />
      <Caption text={s.caption} />
      {s.audio ? <Audio src={staticFile(s.audio)} /> : null}
    </AbsoluteFill>
  );
};

export const ShopLong: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{background: "#000"}}>
      {P.scenes.map((s) => {
        const from = at;
        const d = frames(s);
        at += d;
        return (
          <Sequence key={String(s.id)} from={from} durationInFrames={d}>
            <SceneView s={s} />
          </Sequence>
        );
      })}
      {P.bgm ? <Audio src={staticFile(P.bgm)} volume={P.bgmVolume ?? 0.06} loop /> : null}
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  const total = P.scenes.reduce((a, s) => a + frames(s), 0);
  return <Composition id="ShopLong" component={ShopLong} durationInFrames={Math.max(total, 1)} fps={FPS} width={1920} height={1080} />;
};
