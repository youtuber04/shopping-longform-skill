// 코드로만 만든 3D 제품 장면 (Three.js + @remotion/three) — 사진·영상 소스 없이 모양·색만 파라미터로 모델링
// mode: spin(돌려 보기) / explode(뚜껑 열림·커버·내솥 분리) / heat(열판 vs IH 가열) / pressure(고압·무압 다이얼+김) / gauge(기압 2개 비교)
import React, {useMemo} from "react";
import * as THREE from "three";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Scene} from "../types";
import {BG, C, font, isDark} from "../theme";
import {Pop, Hi, Chip} from "../parts";

export type Cooker = {shape?: "round" | "egg" | "cyl"; body: string; band: string; top: string; display: string; pot?: "coat" | "steel"; label?: string};

// 제품별 색·모양 (사진 보고 맞춘 값). scenes.json 의 model3d.cooker 에 이름이나 직접 값을 준다
export const COOKERS: Record<string, Cooker> = {
  cuchen_fit: {shape: "round", body: "#F4F1EA", band: "#F4F1EA", top: "#F7F5F0", display: "#FF6A2B", pot: "coat"},
  cuckoo_r0615: {shape: "egg", body: "#2A2B2E", band: "#B9BDC4", top: "#2A2B2E", display: "#E8EEF5", pot: "coat"},
  cuchen_brain: {shape: "round", body: "#EFEBE3", band: "#EFEBE3", top: "#F3F0EA", display: "#9AA3AD", pot: "coat"},
  cuckoo_light: {shape: "cyl", body: "#55585E", band: "#AEB3BA", top: "#66696F", display: "#FF3B30", pot: "coat"},
  cuchen_grain: {shape: "cyl", body: "#4A4B4F", band: "#4A4B4F", top: "#3F4044", display: "#8FB3FF", pot: "coat"},
  cuckoo_master: {shape: "cyl", body: "#F5F6F7", band: "#B7BCC3", top: "#F2F3F5", display: "#FFFFFF", pot: "steel"},
};

const PROFILES: Record<string, [number, number][]> = {
  round: [[0, 0], [0.82, 0], [0.94, 0.06], [1.0, 0.25], [1.02, 0.7], [1.0, 1.0], [0.95, 1.15]],
  egg: [[0, 0], [0.62, 0], [0.86, 0.12], [1.04, 0.45], [1.06, 0.75], [1.0, 1.0], [0.93, 1.15]],
  cyl: [[0, 0], [0.9, 0], [0.98, 0.05], [1.0, 0.2], [1.0, 1.05], [0.97, 1.15]],
};

const lathe = (pts: [number, number][], seg = 96) => {
  // 점 몇 개로 준 옆모습을 부드러운 곡선(40점)으로 바꿔 돌린다
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal");
  const v = curve.getPoints(Math.max(40, pts.length * 8)).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y));
  return new THREE.LatheGeometry(v, seg);
};

const Look: React.FC<{y: number}> = ({y}) => {
  const {camera} = useThree();
  camera.lookAt(0, y, 0);
  return null;
};

// 밥솥 한 대
const CookerMesh: React.FC<{c: Cooker; open?: number; potUp?: number; coverUp?: number; ghost?: boolean; heat?: "plate" | "ih" | null; glow?: number; dial?: number; steam?: number; x?: number; rotY?: number}> = ({c, open = 0, potUp = 0, coverUp = 0, ghost, heat, glow = 0, dial = 0, steam = 0, x = 0, rotY = 0}) => {
  const f = useCurrentFrame();
  const body = useMemo(() => lathe(PROFILES[c.shape || "round"]), [c.shape]);
  const band = useMemo(() => lathe([[0.95, 1.15], [0.94, 1.25], [0.9, 1.33]]), []);
  const lid = useMemo(() => lathe([[0.9, 0], [0.88, 0.12], [0.75, 0.26], [0.45, 0.33], [0, 0.35]]), []);
  const pot = useMemo(() => lathe([[0, 0.12], [0.7, 0.12], [0.8, 0.2], [0.82, 1.2], [0.86, 1.24]]), []);
  const mBody = <meshStandardMaterial color={c.body} roughness={0.35} metalness={0.1} transparent={!!ghost} opacity={ghost ? 0.16 : 1} side={THREE.DoubleSide} />;
  const steel = c.pot === "steel";
  return (
    <group position={[x, 0, 0]} rotation={[0, rotY, 0]}>
      <mesh geometry={body}>{mBody}</mesh>
      <mesh geometry={band}>
        <meshStandardMaterial color={c.band} roughness={0.25} metalness={0.55} transparent={!!ghost} opacity={ghost ? 0.2 : 1} />
      </mesh>
      {/* 앞면 표시창 */}
      {!ghost ? (
        <mesh position={[0, 0.72, 1.03]}>
          <planeGeometry args={[0.3, 0.16]} />
          <meshStandardMaterial color="#141519" emissive={c.display} emissiveIntensity={0.18} roughness={0.2} />
        </mesh>
      ) : null}
      {/* 내솥 */}
      <mesh geometry={pot} position={[potUp * 1.85, potUp * 0.2, potUp * 0.3]}>
        <meshStandardMaterial color={steel ? "#EEF1F4" : "#26272B"} metalness={steel ? 0.45 : 0.25} roughness={steel ? 0.28 : 0.45} emissive={steel ? "#5A6470" : "#000000"} emissiveIntensity={steel ? 0.25 : 0} side={THREE.DoubleSide} />
      </mesh>
      {/* 가열 방식 */}
      {heat === "plate" ? (
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.05, 48]} />
          <meshStandardMaterial color="#331100" emissive="#FF5A1F" emissiveIntensity={0.6 + glow * 2.2} />
        </mesh>
      ) : null}
      {heat === "ih"
        ? [0.3, 0.55, 0.8, 1.05].map((h, i) => (
            <mesh key={i} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.9, 0.028, 12, 64]} />
              <meshStandardMaterial color="#331100" emissive="#FF7A1F" emissiveIntensity={0.6 + glow * 2.2} />
            </mesh>
          ))
        : null}
      {heat === "ih"
        ? [0.25, 0.45, 0.65].map((r, i) => (
            <mesh key={"b" + i} position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.024, 10, 48]} />
              <meshStandardMaterial color="#331100" emissive="#FF7A1F" emissiveIntensity={0.6 + glow * 2.2} />
            </mesh>
          ))
        : null}
      {/* 뚜껑(뒤쪽 경첩) + 분리형 커버 */}
      <group position={[0, 1.33, -0.88]} rotation={[-open * 0.85, 0, 0]}>
        <group position={[0, 0, 0.88]}>
          <mesh geometry={lid}>
            <meshStandardMaterial color={c.top} roughness={0.3} metalness={0.15} transparent={!!ghost} opacity={ghost ? 0.18 : 1} side={THREE.DoubleSide} />
          </mesh>
          {/* 압력 다이얼 + 추 */}
          <mesh position={[0, 0.37, 0.2]}>
            <cylinderGeometry args={[0.2, 0.22, 0.08, 40]} />
            <meshStandardMaterial color="#C9CDD3" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.42, 0.2]} rotation={[0, dial * Math.PI * 0.8, 0]}>
            <boxGeometry args={[0.05, 0.03, 0.3]} />
            <meshStandardMaterial color={dial > 0.5 ? "#2F7BFF" : "#FF7A1F"} emissive={dial > 0.5 ? "#2F7BFF" : "#FF7A1F"} emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 0.39, -0.32]}>
            <cylinderGeometry args={[0.09, 0.1, 0.12, 24]} />
            <meshStandardMaterial color="#8E949C" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.04, 0]} visible={coverUp === 0}>
            <cylinderGeometry args={[0.8, 0.8, 0.04, 48]} />
            <meshStandardMaterial color="#C3C8CF" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>
      {/* 빠져나온 커버(별도) */}
      {coverUp > 0 ? (
        <mesh position={[-2.0 * coverUp, 1.2 + coverUp * 0.6, 0.4]} rotation={[0.9 * coverUp, 0, -0.25 * coverUp]}>
          <cylinderGeometry args={[0.8, 0.8, 0.04, 48]} />
          <meshStandardMaterial color="#E3E7EC" metalness={0.45} roughness={0.3} emissive="#7C8794" emissiveIntensity={0.3} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
      {/* 김 */}
      {steam > 0
        ? Array.from({length: 14}).map((_, i) => {
            const ph = (f * 0.018 + i / 14) % 1;
            return (
              <mesh key={"s" + i} position={[Math.sin(i * 2.1 + ph * 3) * 0.1, 1.8 + ph * 1.0, -0.32 + Math.cos(i) * 0.05]} scale={0.05 + ph * 0.15}>
                <sphereGeometry args={[1, 12, 12]} />
                <meshStandardMaterial color="#FFFFFF" transparent opacity={(1 - ph) * 0.45 * steam} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

const resolve = (v: any): Cooker => (typeof v === "string" ? COOKERS[v] || COOKERS.cuchen_fit : v || COOKERS.cuchen_fit);

export const Model3D: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const m: any = (s as any).model3d || {};
  const mode = m.mode || "spin";
  const c1 = resolve(m.cooker);
  const c2 = resolve(m.cooker2 || m.cooker);
  const t = Math.min(1, f / Math.max(1, durationInFrames * 0.75));
  const sp = spring({frame: f - 6, fps, config: {damping: 16}});
  const dark = isDark(s.bg || "blue");
  const spinY = interpolate(f, [0, durationInFrames], [-0.5, 0.5]) + (mode === "spin" ? f * 0.012 : 0);
  const glow = 0.5 + 0.5 * Math.sin(f / 6);
  const two = mode === "heat" || mode === "gauge";

  return (
    <AbsoluteFill style={{background: BG[s.bg || "blue"]}}>
      <ThreeCanvas width={width} height={height} camera={{position: [0, mode === "explode" ? 2.4 : 1.6, two ? 6.2 : mode === "explode" ? 7.2 : 4.4], fov: 38}}>
        <Look y={mode === "explode" ? 1.35 : two ? 0.9 : 0.95} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#BFD4FF" />
        <pointLight position={[0, 3, 3]} intensity={0.6} />
        {mode === "spin" ? <CookerMesh c={c1} rotY={spinY} /> : null}
        {mode === "explode" ? <CookerMesh c={c1} rotY={-0.35 + spinY * 0.3} open={sp} potUp={interpolate(t, [0.25, 0.8], [0, 1.15], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})} coverUp={m.cover ? interpolate(t, [0.2, 0.7], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"}) : 0} /> : null}
        {mode === "heat" ? (
          <>
            <CookerMesh c={c1} x={-1.45} ghost heat="plate" glow={glow} rotY={0.25} />
            <CookerMesh c={c2} x={1.45} ghost heat="ih" glow={glow} rotY={-0.25} />
          </>
        ) : null}
        {mode === "pressure" ? <CookerMesh c={c1} rotY={-0.3 + spinY * 0.2} dial={interpolate(t, [0.35, 0.6], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})} steam={t < 0.5 ? 1 : 0.35} /> : null}
        {mode === "gauge" ? (
          <>
            <CookerMesh c={c1} x={-1.45} rotY={0.3} steam={0.7} />
            <CookerMesh c={c2} x={1.45} rotY={-0.3} steam={1} />
          </>
        ) : null}
      </ThreeCanvas>

      {/* 글자 겹침(HTML) */}
      {s.title ? (
        <Pop style={{position: "absolute", top: 56, left: 0, right: 0, textAlign: "center", fontFamily: font, fontWeight: 900, fontSize: 60, letterSpacing: -1.5, zIndex: 5}}>
          <span style={{display: "inline-block", padding: "10px 40px", borderRadius: 999, background: dark ? "rgba(10,12,18,0.55)" : "rgba(255,255,255,0.9)", boxShadow: "0 10px 30px rgba(0,0,0,0.15)"}}>
            <Hi text={s.title} color={dark ? C.white : C.ink} hi={dark ? C.yellow : C.blue} />
          </span>
        </Pop>
      ) : null}
      {two && (s.left || s.right) ? (
        <>
          {[s.left, s.right].map((d, i) =>
            d ? (
              <Pop key={i} delay={8 + i * 10} style={{position: "absolute", bottom: 150, left: i === 0 ? 260 : 1130, width: 540, textAlign: "center", fontFamily: font}}>
                <div style={{display: "inline-block", background: i === 1 || d.good ? C.yellow : C.white, color: C.ink, fontWeight: 900, fontSize: 44, padding: "10px 30px", borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.25)"}}>{d.title}</div>
                {(d.items || []).map((it, k) => (
                  <div key={k} style={{marginTop: 12, color: dark ? C.white : C.ink, fontWeight: 700, fontSize: 32, textShadow: dark ? "0 2px 10px rgba(0,0,0,0.5)" : "none"}}>{it.text}</div>
                ))}
              </Pop>
            ) : null,
          )}
        </>
      ) : null}
      {!two && s.items ? (
        <div style={{position: "absolute", left: 110, top: 300, display: "flex", flexDirection: "column", gap: 20}}>
          {s.items.map((it, i) => (
            <Pop key={i} delay={10 + i * Math.max(8, Math.round(durationInFrames * 0.5 / s.items!.length))} from="left">
              <Chip text={it.text} size={34} dark={!dark} accent={i === 0 ? C.yellow : C.blue} />
            </Pop>
          ))}
        </div>
      ) : null}
      {mode === "pressure" ? (
        <div style={{position: "absolute", right: 130, top: 340, fontFamily: font, textAlign: "center", background: "rgba(10,12,18,0.82)", padding: "26px 44px", borderRadius: 28}}>
          <div style={{fontSize: 30, fontWeight: 700, color: "#C9D4EA"}}>다이얼</div>
          <div style={{marginTop: 10, fontSize: 84, fontWeight: 900, color: t < 0.5 ? "#FF8A3D" : "#6FB1FF", textShadow: "0 6px 24px rgba(0,0,0,0.25)"}}>{t < 0.5 ? m.high || "고압" : m.low || "무압"}</div>
          <div style={{marginTop: 6, fontSize: 32, fontWeight: 700, color: C.white}}>{t < 0.5 ? "찰진 밥" : "고슬고슬한 밥"}</div>
        </div>
      ) : null}
      <div style={{position: "absolute", right: 34, bottom: 132, fontFamily: font, fontSize: 20, fontWeight: 500, color: dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.35)"}}>3D 이해를 돕기 위한 그래픽 · 실제 제품과 다를 수 있음</div>
    </AbsoluteFill>
  );
};
