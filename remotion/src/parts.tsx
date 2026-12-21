// 공통 부품: 등장 애니메이션, 아래 자막, 왼쪽 위 제품 배지, 사진/영상, 강조 제목, 칩
import React from "react";
import {Img, OffthreadVideo, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import pretendardBold from "./fonts/Pretendard-Bold.otf";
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
        <OffthreadVideo src={staticFile(src)} startFrom={Math.round(start * fps / rate)} playbackRate={rate} muted style={common} />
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
// ⛔ 자막은 한 문장을 한 줄에 그대로(2026-12-21 사용자 지시: 「…가격대가 10만 / 원대잖아요」「…바로 / 갈게요」처럼 나누지 말 것).
// 화면 폭(글자 들어갈 자리 약 1680px, Pretendard Bold 58 기준)을 넘을 때만 단어 단위로, 줄 길이가 비슷하게 나눈다.
const SUB_PX = 58;
const textWidth = (t: string) =>
  [...t].reduce((a, ch) => a + SUB_PX * (/[가-힣ㄱ-ㆎ]/.test(ch) ? 0.96 : ch === " " ? 0.27 : /[0-9A-Za-z]/.test(ch) ? 0.6 : 0.5), 0);
export const splitCaption = (s: string, maxPx = 1680): string[] => {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return [""];
  const total = textWidth(t);
  if (total <= maxPx) return [t];
  const words = t.split(" ");
  const n = Math.ceil(total / maxPx);
  const target = total / n;
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = (cur + " " + w).trim();
    // 목표 길이를 넘기면 줄을 끊되, 한 줄이 화면 폭을 넘지 않게
    if (cur && (textWidth(next) > maxPx || (textWidth(next) > target * 1.08 && out.length < n - 1))) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
};

// 자막 = 「V9.0 자동차롱폼」 자막 스타일(2026-12-21 사용자 지시, 원래 2026-10-25 승인·고정):
// Pretendard Bold 58, 한 줄, 아래 가운데 흰 알약 상자, 읽기 전 글자 남색(#0B1F4D) → 읽는 순간 왼쪽부터 파랑(#1A5CFF)으로 채워짐(카라오케)
const SUB_NAVY = "#0B1F4D";
const SUB_BLUE = "#1A5CFF";
const subFontHandle = delayRender("자막 글꼴(Pretendard Bold)");
new FontFace("PretendardSub", `url(${pretendardBold})`, {weight: "700"})
  .load()
  .then((ff) => {
    (document as any).fonts.add(ff);
    continueRender(subFontHandle);
  })
  .catch(() => continueRender(subFontHandle));

export const Caption: React.FC<{text: string}> = ({text}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const chunks = splitCaption(text.replace(/\[\[|\]\]/g, "")); // 강조 표시([[ ]])는 빼고, 화면에 들어가면 한 문장 한 줄
  const total = chunks.reduce((a, c) => a + Math.max(c.length, 4), 0);
  let acc = 0;
  let cur = chunks[chunks.length - 1];
  let end = durationInFrames;
  for (const c of chunks) {
    const e = acc + (Math.max(c.length, 4) / total) * durationInFrames;
    if (f < e) {
      cur = c;
      end = e;
      break;
    }
    acc = e;
  }
  if (!cur) return null;
  const start = f < end ? acc : end;
  const prog = Math.min(1, Math.max(0, (f - start) / Math.max(1, end - start)));
  const words = cur.split(" ");
  const wt = words.reduce((a, w) => a + w.length, 0) || 1;
  let done = 0;
  return (
    <div style={{position: "absolute", left: 70, right: 70, bottom: 90, display: "flex", justifyContent: "center", zIndex: 60}}>
      <div style={{background: "#FFFFFF", borderRadius: 999, padding: "8px 30px", fontFamily: "PretendardSub, " + font, fontWeight: 700, fontSize: 58, lineHeight: 1.25, whiteSpace: "nowrap", letterSpacing: -0.5}}>
        {words.map((w, i) => {
          const a = done / wt;
          done += w.length;
          const b = done / wt;
          const fill = Math.min(1, Math.max(0, (prog - a) / Math.max(0.0001, b - a)));
          return (
            <React.Fragment key={i}>
              {i > 0 ? " " : ""}
              <span style={{backgroundImage: `linear-gradient(90deg, ${SUB_BLUE} ${fill * 100}%, ${SUB_NAVY} ${fill * 100}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent"}}>{w}</span>
            </React.Fragment>
          );
        })}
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
