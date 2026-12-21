// 공통 부품: 등장 애니메이션, 아래 자막, 왼쪽 위 제품 배지, 사진/영상, 강조 제목, 칩
import React from "react";
import {Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {C, font} from "./theme";

export const usePop = (delay = 0, damping = 14) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping, mass: 0.7}});
};

// 아래에서 솟아오르며 커지는 등장
export const Pop: React.FC<{delay?: number; style?: React.CSSProperties; children: React.ReactNode; from?: "up" | "left" | "right" | "scale"}> = ({delay = 0, style, children, from = "up"}) => {
  const p = usePop(delay);
  const o = interpolate(p, [0, 1], [0, 1]);
  const t =
    from === "left" ? `translateX(${(1 - p) * -60}px)` : from === "right" ? `translateX(${(1 - p) * 60}px)` : from === "scale" ? `scale(${0.6 + 0.4 * p})` : `translateY(${(1 - p) * 40}px) scale(${0.92 + 0.08 * p})`;
  return <div style={{opacity: o, transform: t, ...style}}>{children}</div>;
};

const isVideo = (s?: string) => !!s && /\.(mp4|webm|mov|mkv)$/i.test(s);

// 사진은 천천히 확대(켄번스), 영상은 소리 없이 재생
export const Media: React.FC<{src?: string; start?: number; fit?: "cover" | "contain"; style?: React.CSSProperties; zoom?: boolean; rate?: number}> = ({src, start = 0, fit = "cover", style, zoom = true, rate = 1}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  if (!src) return null;
  const k = zoom ? interpolate(f, [0, durationInFrames], [1.0, 1.08]) : 1;
  const common: React.CSSProperties = {width: "100%", height: "100%", objectFit: fit, transform: `scale(${k})`};
  return (
    <div style={{overflow: "hidden", ...style}}>
      {isVideo(src) ? (
        <OffthreadVideo src={staticFile(src)} startFrom={Math.round(start * fps)} playbackRate={rate} muted style={common} />
      ) : (
        <Img src={staticFile(src)} style={common} />
      )}
    </div>
  );
};

// [[강조]] → 색 강조
export const Hi: React.FC<{text?: string; color: string; hi: string; style?: React.CSSProperties}> = ({text = "", color, hi, style}) => {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return (
    <span style={{color, ...style}}>
      {parts.map((p, i) =>
        p.startsWith("[[") ? (
          <span key={i} style={{color: hi}}>
            {p.slice(2, -2)}
          </span>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </span>
  );
};

// 흰 알약 칩(파란 동그라미 점 + 글)
export const Chip: React.FC<{text: string; dark?: boolean; size?: number; accent?: string}> = ({text, dark, size = 30, accent = C.blue}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: `${size * 0.35}px ${size * 0.7}px`,
      borderRadius: 999,
      background: dark ? "rgba(20,22,28,0.92)" : "rgba(255,255,255,0.96)",
      color: dark ? C.white : C.ink,
      fontFamily: font,
      fontWeight: 700,
      fontSize: size,
      boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
      whiteSpace: "nowrap",
    }}
  >
    <span style={{width: size * 0.62, height: size * 0.62, borderRadius: 99, background: accent, display: "inline-block", boxShadow: `0 0 0 4px ${accent}33`}} />
    {text}
  </div>
);

// 왼쪽 위 「1번 | 제품명」 배지
export const Badge: React.FC<{badge?: string}> = ({badge}) => {
  if (!badge) return null;
  const [n, name] = badge.includes("|") ? badge.split("|") : ["", badge];
  return (
    <div style={{position: "absolute", left: 34, top: 30, display: "flex", alignItems: "center", gap: 10, padding: "8px 20px 8px 8px", background: "rgba(255,255,255,0.95)", borderRadius: 999, boxShadow: "0 6px 18px rgba(0,0,0,0.15)", fontFamily: font, zIndex: 50}}>
      {n ? <span style={{background: C.blue, color: C.white, borderRadius: 999, padding: "4px 14px", fontWeight: 900, fontSize: 24}}>{n}번</span> : null}
      <span style={{color: C.ink, fontWeight: 700, fontSize: 26}}>{name}</span>
    </div>
  );
};

// 자막을 18자 안팎 덩어리로 나눠 글자 수 비율대로 시간 배분
export const splitCaption = (s: string, max = 20): string[] => {
  const words = s.replace(/\s+/g, " ").trim().split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) {
      out.push(cur.trim());
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur.trim());
  return out.length ? out : [""];
};

// 아래 가운데 흰 자막 상자(왼쪽 파란 막대)
export const Caption: React.FC<{text: string}> = ({text}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const chunks = splitCaption(text.replace(/\[\[|\]\]/g, "")); // 자막에는 강조 표시([[ ]])를 빼고 보여 준다
  const total = chunks.reduce((a, c) => a + Math.max(c.length, 4), 0);
  let acc = 0;
  let cur = chunks[chunks.length - 1];
  for (const c of chunks) {
    const end = acc + (Math.max(c.length, 4) / total) * durationInFrames;
    if (f < end) {
      cur = c;
      break;
    }
    acc = end;
  }
  if (!cur) return null;
  return (
    <div style={{position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", zIndex: 60}}>
      <div style={{display: "flex", alignItems: "center", gap: 18, background: "rgba(255,255,255,0.97)", borderRadius: 12, padding: "14px 34px 14px 22px", boxShadow: "0 8px 26px rgba(0,0,0,0.22)", fontFamily: font}}>
        <span style={{width: 6, height: 40, background: C.blue, borderRadius: 3}} />
        <span style={{color: C.ink, fontWeight: 700, fontSize: 42, letterSpacing: -0.5}}>{cur}</span>
      </div>
    </div>
  );
};

// 흰 카드
export const Card: React.FC<{style?: React.CSSProperties; children: React.ReactNode; dark?: boolean}> = ({style, children, dark}) => (
  <div style={{background: dark ? "rgba(255,255,255,0.08)" : C.white, borderRadius: 26, boxShadow: dark ? "none" : "0 18px 50px rgba(20,40,90,0.16)", border: dark ? "1px solid rgba(255,255,255,0.15)" : "none", ...style}}>{children}</div>
);

export const Mark: React.FC<{ok?: boolean; size?: number}> = ({ok, size = 56}) => (
  <div style={{width: size, height: size, borderRadius: 99, background: ok ? C.blue : C.red, color: C.white, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: size * 0.55, fontFamily: font, boxShadow: `0 0 0 8px ${ok ? C.blue : C.red}22`}}>
    {ok ? "✓" : "✕"}
  </div>
);
