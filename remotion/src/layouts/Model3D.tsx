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

// 스튜디오 반사판과 접지 그림자를 외부 파일 없이 생성한다.
function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const Studio = () => {
  const {scene} = useThree();
  const env = useMemo(() => texture(512, 256, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    ["#e6ebf4", "#8390a4", "#262a34", "#a9aeb7", "#2b2c31"].forEach((c,i)=>g.addColorStop(i/4,c));
    ctx.fillStyle = g; ctx.fillRect(0,0,512,256);
    for (const [x,w,top,h] of [[20,58,30,133],[86,5,36,120],[164,84,58,75],[308,16,22,146],[335,4,26,140],[446,34,55,86]]) {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x,top,w,h);
    }
  }), []);
  env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentIntensity = 0.88;
  return null;
};

function ring(r: number, y: number, size: number, color: string, metal=0.82) {
  return <mesh position={[0,y,0]} rotation={[Math.PI/2,0,0]}>
    <torusGeometry args={[r,size,8,96]} />
    <meshStandardMaterial color={color} metalness={metal} roughness={0.21} />
  </mesh>;
}

const Cover = () => <>
  <mesh><cylinderGeometry args={[0.8,0.8,0.04,80]}/>
    <meshStandardMaterial color="#c8cbd0" metalness={0.91} roughness={0.28}/></mesh>
  {[-1,1].map(side => <group key={side} rotation={[side===1 ? 0 : Math.PI,0,0]}>
    {ring(.756,.02,.036,"#464850",.15)}
    {ring(.68,.021,.012,"#f9fafc")}
    {ring(.56,.022,.01,"#a7acb3")}
    {ring(.24,.022,.019,"#f2f3f5")}
    {ring(.098,.035,.035,"#555861",.25)}
    {Array.from({length:20},(_,k)=><mesh key={k} position={[.415*Math.cos(k*Math.PI/10),.02,.415*Math.sin(k*Math.PI/10)]}>
      <cylinderGeometry args={[.015,.015,.004,8]}/><meshStandardMaterial color="#22252b"/>
    </mesh>)}
  </group>)}
</>;

const Details: React.FC<{c:Cooker}> = ({c}) => {
  const display = useMemo(()=>texture(512,256,ctx=>{
    const g=ctx.createLinearGradient(0,0,60,256);
    g.addColorStop(0,"#454952");g.addColorStop(.5,"#191d24");g.addColorStop(1,"#07090e");
    ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(1,1,510,254,46);ctx.fill();
    ctx.strokeStyle="#aab0bc";ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle=c.display;ctx.shadowColor=c.display;ctx.shadowBlur=10;
    ctx.font="bold 86px monospace";ctx.textAlign="center";ctx.fillText("12:00",256,119);
    ctx.shadowBlur=0;ctx.fillStyle="#caced6";
    for(let x=96;x<490;x+=80){ctx.beginPath();ctx.arc(x,188,17,0,Math.PI*2);ctx.stroke();ctx.fillRect(x-7,187,14,2)}
    ctx.fillRect(326,181,2,14);
  }),[c.display]);
  return <>
    <mesh position={[0,.7,c.shape==="egg"?1.065:c.shape==="round"?1.025:1.015]} rotation={[-.035,0,0]}>
      <planeGeometry args={[.55,.275]}/><meshBasicMaterial map={display} transparent toneMapped={false}/>
    </mesh>
    {ring(c.shape==="cyl" ? .97:.95,1.15,.012,"#34383f",.28)}
    {ring(.905,1.326,.012,"#dadfe6")}
    {ring(.88,1.294,.032,"#35373d",.18)}
    <mesh position={[0,.009,0]}><cylinderGeometry args={[.72,.68,.074,72]}/><meshStandardMaterial color="#181b22" roughness={.58}/></mesh>
  </>;
};

// 밥솥 한 대
const CookerMesh: React.FC<{c: Cooker; open?: number; potUp?: number; coverUp?: number; ghost?: boolean; heat?: "plate" | "ih" | null; glow?: number; dial?: number; steam?: number; x?: number; rotY?: number}> = ({c, open = 0, potUp = 0, coverUp = 0, ghost, heat, glow = 0, dial = 0, steam = 0, x = 0, rotY = 0}) => {
  const f = useCurrentFrame();
  const soft = useMemo(()=>texture(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"#fff");g.addColorStop(.42,"#ffffffa0");g.addColorStop(.72,"#ffffff12");g.addColorStop(1,"#ffffff00");
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }),[]);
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
      {!ghost ? <Details c={c}/> : null}
      <mesh position={[0,-.031,0]} rotation={[-Math.PI/2,0,0]}>
        <planeGeometry args={[3.6,3.6]}/><meshBasicMaterial map={soft} color="#09101f" transparent opacity={.82} depthWrite={false}/>
      </mesh>
      {!ghost && open > 0 && <mesh position={[0,.67,0]}><cylinderGeometry args={[.872,.85,1.26,80]}/><meshStandardMaterial color="#282a30" side={THREE.BackSide} roughness={.63}/></mesh>}
      <group position={[potUp*1.8, .18*potUp + 1.32*Math.sin(Math.min(1,potUp/1.15)*Math.PI),0]}>
        <mesh geometry={pot}>
          <meshStandardMaterial color={steel ? "#dde1e6" : "#323339"} metalness={steel ? .92 : .52} roughness={steel ? .24 : .42} side={THREE.DoubleSide} />
        </mesh>
        {ring(.86,1.24,.018,"#c3c5ca")}
        {ring(.822,1.185,.009,"#8d9099")}
        {steel ? <mesh position={[0,.65,0]}><cylinderGeometry args={[.81,.79,1.1,96,1,true]}/><meshStandardMaterial color="#292b30" side={THREE.BackSide}/></mesh> : null}
      </group>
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
      <group position={[0, 1.33, -0.88]} rotation={[-open * 1.29, 0, 0]}>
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
          <group position={[0,-.04,0]} visible={coverUp===0}><Cover/></group>
        </group>
      </group>
      {/* 빠져나온 커버(별도) */}
      {coverUp > 0 ? (
        <group position={[-2.0 * coverUp, 1.29 + coverUp * 0.6, 0.4]} rotation={[0.95 * coverUp, 0, -0.25 * coverUp]}>
          <Cover/>
        </group>
      ) : null}
      {/* 김 */}
      {steam > 0
        ? Array.from({length: 14}).map((_, i) => {
            const ph = (f * 0.018 + i / 14) % 1;
            return (
              <sprite key={i} position={[Math.sin(i*2.1+ph*4)*.09,1.8+ph*1.0,-.32+Math.cos(i)*.05]} scale={[.19+ph*.5,.35+ph*.7,1]}>
                <spriteMaterial map={soft} transparent opacity={Math.sin(Math.PI*ph)*.14*steam} depthWrite={false} />
              </sprite>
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
      <ThreeCanvas width={width} height={height} camera={{position: [0, mode === "explode" ? 2.4 : 1.6, two ? 7.05 : mode === "explode" ? 7.6 : 5.22], fov: 38}}>
        <Look y={mode === "explode" ? 1.48 : two ? 0.64 : 0.88} />
        <Studio/>
        <ambientLight intensity={0.26} />
        <directionalLight position={[3, 5, 4]} intensity={1.18} />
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
              <Pop key={i} delay={8 + i * 10} style={{position: "absolute", bottom: 218, left: i === 0 ? 260 : 1130, width: 540, textAlign: "center", fontFamily: font}}>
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
      <div style={{position: "absolute", right: 64, top: 184, fontFamily: font, fontSize: 23, fontWeight: 500, color: dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.35)"}}>3D 이해를 돕기 위한 그래픽 · 실제 제품과 다를 수 있음</div>
    </AbsoluteFill>
  );
};
