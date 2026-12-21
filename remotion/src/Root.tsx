import React from "react";
import {AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile, useCurrentFrame} from "remotion";
import props from "./props.json";
import {Props, Scene} from "./types";
import {LAYOUTS} from "./layouts/Layouts";
import {Badge, Caption} from "./parts";

const P = props as unknown as Props;
const FPS = P.fps || 30;
const frames = (s: Scene) => Math.max(1, Math.round((s.dur || 2) * FPS));

// 장면 사이 짧은 흰 번쩍임 없이, 4프레임 밀어내기 전환
const SceneView: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const L = LAYOUTS[s.layout] || LAYOUTS.footage;
  const o = interpolate(f, [0, 4], [0.6, 1], {extrapolateRight: "clamp"});
  return (
    <AbsoluteFill style={{opacity: o}}>
      <L s={s} />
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
