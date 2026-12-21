import {BuyingGuide} from "./BuyingGuide";
// 기준 영상에서 뽑은 화면 틀 10가지. 모든 글은 scenes.json 에서 온다.
import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {Scene} from "../types";
import {BG, C, font, isDark} from "../theme";
import {Card, Chip, Hi, Mark, Media, Pop} from "../parts";
import {Model3D} from "./Model3D";
import {LinkCta} from "./LinkCta";

const stepDelay = (i: number, n: number, durF: number) => Math.min(8 + i * 10, Math.max(8, (durF * 0.6 * i) / Math.max(n, 1)));

const Title: React.FC<{s: Scene; size?: number; align?: "center" | "left"}> = ({s, size = 84, align = "center"}) => {
  const dark = isDark(s.bg);
  return (
    <div style={{textAlign: align, fontFamily: font, fontWeight: 900, fontSize: size, letterSpacing: -2, lineHeight: 1.18}}>
      {s.kicker ? (
        <Pop>
          <span style={{display: "inline-block", background: dark ? C.white : C.blue, color: dark ? C.blue : C.white, borderRadius: 999, padding: "6px 22px", fontSize: size * 0.34, fontWeight: 900, marginBottom: 14, letterSpacing: 0}}>{s.kicker}</span>
        </Pop>
      ) : null}
      <Pop delay={4}>
        <Hi text={s.title} color={dark ? C.white : C.ink} hi={dark ? C.yellow : C.blue} />
      </Pop>
    </div>
  );
};

// 1) 화면 가득 실사 + 떠 있는 칩
export const Footage: React.FC<{s: Scene}> = ({s}) => (
  <AbsoluteFill style={{background: C.black}}>
    {s.media2 ? (
      <div style={{display: "flex", width: "100%", height: "100%", gap: 6}}>
        <Media src={s.media} start={s.start} style={{flex: 1}} />
        <Media src={s.media2} start={s.start2} style={{flex: 1}} />
      </div>
    ) : (
      <Media src={s.media} start={s.start} rate={s.rate} style={{width: "100%", height: "100%"}} />
    )}
    {(s.chips || []).map((c, i) => (
      <Pop key={i} delay={6 + i * 9} style={{position: "absolute", left: `${c.x * 100}%`, top: `${c.y * 100}%`}}>
        <Chip text={c.text} />
      </Pop>
    ))}
    {s.title ? (
      <div style={{position: "absolute", left: 90, top: 120, maxWidth: 1100, textShadow: "0 4px 20px rgba(0,0,0,0.5)"}}>
        <Title s={{...s, bg: "black"}} size={72} align="left" />
      </div>
    ) : null}
  </AbsoluteFill>
);

// 2) 무대 조명 위 제품 + 제목 알약 + 왼쪽 칩 목록
export const Hero: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const glow = interpolate(Math.sin(f / 12), [-1, 1], [0.7, 1]);
  return (
    <AbsoluteFill style={{background: BG.stage}}>
      {/* 바닥 빛 고리 */}
      <div style={{position: "absolute", left: "50%", top: 760, width: 900, height: 170, marginLeft: -450, borderRadius: "50%", border: "6px solid #FFE3B0", boxShadow: `0 0 ${80 * glow}px #FFB45A, inset 0 0 ${60 * glow}px #FFB45A`, opacity: 0.85}} />
      <Pop from="fade" style={{position: "absolute", left: 660, top: 230, width: 600, height: 600}}>
        <Card style={{width: "100%", height: "100%", overflow: "hidden", padding: 30, background: "#FFFFFF"}}>
          <Media src={s.media} start={s.start} fit="contain" style={{width: "100%", height: "100%"}} />
        </Card>
      </Pop>
      {s.title ? (
        <Pop style={{position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
          <div style={{background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.3)", color: C.white, padding: "12px 34px", borderRadius: 999, fontFamily: font, fontWeight: 700, fontSize: 36}}>
            <Hi text={s.title} color={C.white} hi={C.yellow} />
          </div>
        </Pop>
      ) : null}
      <div style={{position: "absolute", left: 110, top: 330, display: "flex", flexDirection: "column", gap: 22}}>
        {(s.items || []).map((it, i) => (
          <Pop key={i} delay={stepDelay(i, (s.items || []).length, durationInFrames)} from="left">
            <Chip text={it.text} dark size={32} accent={i === 0 ? C.yellow : C.blue} />
          </Pop>
        ))}
      </div>
      {s.price ? (
        <Pop delay={10} style={{position: "absolute", right: 130, top: 300}}>
          <div style={{background: C.yellow, color: C.ink, fontFamily: font, fontWeight: 900, fontSize: 64, padding: "14px 34px", borderRadius: 18, transform: "none", boxShadow: "0 16px 40px rgba(0,0,0,0.35)"}}>{s.price}</div>
        </Pop>
      ) : null}
    </AbsoluteFill>
  );
};

// 3) 큰 제목 + 아이콘 상자
export const TitleLayout: React.FC<{s: Scene}> = ({s}) => {
  const {durationInFrames} = useVideoConfig();
  const dark = isDark(s.bg);
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "white"], alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 60, paddingBottom: 200}}>
      {/* ⛔ 아래 자막 알약을 뺀 화면의 가운데에 오도록 위로 올림(2026-12-21 사용자 지시: 「결론부터 브랜드보다 구성」이 너무 아래) */}
      {s.media ? (
        <Pop from="fade" style={{width: 520, height: 330}}>
          <Card style={{width: "100%", height: "100%", overflow: "hidden"}}>
            <Media src={s.media} start={s.start} style={{width: "100%", height: "100%"}} />
          </Card>
        </Pop>
      ) : null}
      <Title s={s} size={items.length ? 80 : 96} />
      {items.length ? (
        <div style={{display: "flex", gap: 34, alignItems: "center"}}>
          {items.map((it, i) => (
            <React.Fragment key={i}>
              {i > 0 && it.tag === "+" ? <span style={{fontSize: 60, color: dark ? C.white : C.blue, fontWeight: 900}}>+</span> : null}
              <Pop delay={stepDelay(i, items.length, durationInFrames)}>
                <Card dark={dark} style={{width: 270, padding: "34px 20px", textAlign: "center", fontFamily: font}}>
                  <div style={{fontSize: 58, marginBottom: 12}}>{it.icon || "•"}</div>
                  <div style={{fontWeight: 900, fontSize: 36, color: dark ? C.white : C.ink}}>{it.text}</div>
                  {it.sub ? <div style={{fontWeight: 500, fontSize: 24, color: dark ? "#DDE6FF" : C.gray, marginTop: 8}}>{it.sub}</div> : null}
                </Card>
              </Pop>
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// 4) 왼쪽 기능 카드 + 오른쪽 사진/영상
export const Features: React.FC<{s: Scene}> = ({s}) => {
  const {durationInFrames} = useVideoConfig();
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "blue"]}}>
      <div style={{position: "absolute", left: 90, top: 150, width: 560, display: "flex", flexDirection: "column", gap: 24}}>
        {s.title ? <Title s={s} size={52} align="left" /> : null}
        {items.map((it, i) => (
          <Pop key={i} delay={stepDelay(i, items.length, durationInFrames)} from="fade">
            <Card style={{padding: "22px 28px", display: "flex", gap: 20, alignItems: "center", fontFamily: font, background: it.tag === "hi" ? C.yellow : C.white}}>
              <div style={{width: 64, height: 64, borderRadius: 18, background: C.blueSoft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36}}>{it.icon || "✓"}</div>
              <div>
                <div style={{fontWeight: 900, fontSize: 36, color: C.ink}}>{it.text}</div>
                {it.sub ? <div style={{fontWeight: 500, fontSize: 24, color: C.gray, marginTop: 4}}>{it.sub}</div> : null}
              </div>
            </Card>
          </Pop>
        ))}
      </div>
      <Pop from="fade" style={{position: "absolute", right: 80, top: 130, width: 1080, height: 760}}>
        <Card style={{width: "100%", height: "100%", overflow: "hidden", padding: 0}}>
          <Media src={s.media} start={s.start} style={{width: "100%", height: "100%"}} fit={s.media && /\.(png|webp)$/i.test(s.media) ? "contain" : "cover"} />
        </Card>
      </Pop>
    </AbsoluteFill>
  );
};

// 5) 좌우 비교
export const Vs: React.FC<{s: Scene}> = ({s}) => {
  const dark = isDark(s.bg);
  const side = (d: Scene["left"], good: boolean, delay: number) =>
    d ? (
      <Pop delay={delay} style={{flex: 1}}>
        <Card dark={dark} style={{height: d.media ? 700 : 460, marginTop: d.media ? 0 : 120, padding: 36, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: d.media ? "flex-start" : "center", gap: d.media ? 24 : 34, fontFamily: font, border: good ? `4px solid ${C.blue}` : undefined}}>
          <div style={{fontWeight: 900, fontSize: d.media ? 46 : 58, color: dark ? C.white : C.ink, textAlign: "center", lineHeight: 1.2}}>{d.title}</div>
          <Mark ok={good} size={d.media ? 56 : 72} />
          {d.media ? <Media src={d.media} fit="contain" style={{width: "100%", height: 300}} /> : null}
          {(d.items || []).map((it, i) => (
            <div key={i} style={{fontSize: d.media ? 34 : 44, fontWeight: 900, color: good ? C.blue : dark ? "#FFB3B3" : C.red, textAlign: "center"}}>{it.text}</div>
          ))}
        </Card>
      </Pop>
    ) : null;
  const {durationInFrames} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: BG[s.bg || "white"], padding: "110px 120px 150px", flexDirection: "row", gap: 60, alignItems: "flex-start"}}>
      {side(s.left, !!s.left?.good, 4)}
      <div style={{alignSelf: "center", fontFamily: font, fontWeight: 900, fontSize: 80, color: dark ? C.white : C.blue}}>VS</div>
      {side(s.right, s.right?.good !== false, Math.round(durationInFrames * 0.35))}
    </AbsoluteFill>
  );
};

// 6) 가격 강조
export const Price: React.FC<{s: Scene}> = ({s}) => (
  <AbsoluteFill style={{background: BG[s.bg || "blue"]}}>
    <Pop from="fade" style={{position: "absolute", left: 220, top: 170, width: 700, height: 700}}>
      <Card style={{width: "100%", height: "100%", overflow: "hidden", padding: 30}}>
        <Media src={s.media} start={s.start} fit="contain" style={{width: "100%", height: "100%"}} />
      </Card>
    </Pop>
    <div style={{position: "absolute", left: 1010, top: 300, fontFamily: font}}>
      {s.title ? (
        <Pop>
          <div style={{color: C.white, fontWeight: 700, fontSize: 44, marginBottom: 26}}>
            <Hi text={s.title} color={C.white} hi={C.yellow} />
          </div>
        </Pop>
      ) : null}
      <Pop delay={8} from="fade">
        <div style={{display: "inline-block", background: C.yellow, color: C.ink, fontWeight: 900, fontSize: 120, padding: "18px 48px", borderRadius: 26, transform: "none", boxShadow: "0 20px 50px rgba(0,0,0,0.3)"}}>{s.price}</div>
      </Pop>
      {(s.items || []).map((it, i) => (
        <Pop key={i} delay={18 + i * 8} style={{marginTop: 24}}>
          <Chip text={it.text} size={30} />
        </Pop>
      ))}
    </div>
  </AbsoluteFill>
);

// 7) 솔직히 아쉬운 점
export const Cons: React.FC<{s: Scene}> = ({s}) => {
  const {durationInFrames} = useVideoConfig();
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "white"]}}>
      <div style={{position: "absolute", left: 0, right: 0, top: 110, textAlign: "center", fontFamily: font}}>
        <Pop>
          <span style={{background: C.ink, color: C.white, borderRadius: 999, padding: "6px 22px", fontSize: 28, fontWeight: 700}}>솔직히</span>
        </Pop>
        <Pop delay={4}>
          <div style={{color: C.blue, fontWeight: 900, fontSize: 96, letterSpacing: -2, marginTop: 10}}>{(s.title || "아쉬운 점").replace(/\[\[|\]\]/g, "").replace(/^일부\s*구매\s*후기$/, "일부 구매후기")}</div>
        </Pop>
      </div>
      <div style={{position: "absolute", left: 150, top: 420, display: "flex", flexDirection: "column", gap: 22}}>
        {items.map((it, i) => (
          <Pop key={i} delay={stepDelay(i, items.length, durationInFrames)} from="left">
            <div style={{display: "flex", alignItems: "center", gap: 18, fontFamily: font, background: C.white, padding: "14px 28px 14px 16px", borderRadius: 999, boxShadow: "0 10px 28px rgba(0,0,0,0.12)"}}>
              <Mark ok={it.ok} size={44} />
              <span style={{fontSize: 34, fontWeight: 700, color: C.ink}}>{it.text}</span>
            </div>
          </Pop>
        ))}
      </div>
      <Pop from="fade" delay={6} style={{position: "absolute", right: 170, top: 380, width: 560, height: 520}}>
        <Media src={s.media} start={s.start} fit="contain" style={{width: "100%", height: "100%"}} />
      </Pop>
    </AbsoluteFill>
  );
};

// 8) 번호 목록 + 사진
export const Checklist: React.FC<{s: Scene}> = ({s}) => {
  const {durationInFrames} = useVideoConfig();
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "blue"]}}>
      <Pop from="fade" style={{position: "absolute", left: 80, top: 110, width: 1150, height: 800}}>
        <Card style={{width: "100%", height: "100%", overflow: "hidden", padding: 0}}>
          <Media src={s.media} start={s.start} style={{width: "100%", height: "100%"}} />
        </Card>
      </Pop>
      <div style={{position: "absolute", right: 90, top: 200, width: 540, display: "flex", flexDirection: "column", gap: 26}}>
        {s.title ? (
          <div style={{fontFamily: font, fontWeight: 900, fontSize: 50, color: C.white}}>
            <Hi text={s.title} color={C.white} hi={C.yellow} />
          </div>
        ) : null}
        {items.map((it, i) => (
          <Pop key={i} delay={stepDelay(i, items.length, durationInFrames)} from="fade">
            <Card style={{padding: "22px 28px", fontFamily: font, display: "flex", gap: 18, alignItems: "center"}}>
              <span style={{color: C.blue, fontWeight: 900, fontSize: 34}}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{color: C.ink, fontWeight: 700, fontSize: 34}}>{it.text}</span>
            </Card>
          </Pop>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// 9) 5개 제품 한 줄 정리 표
export const Summary: React.FC<{s: Scene}> = ({s}) => {
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "black"], padding: "65px 140px 195px", fontFamily: font}}>
      <div style={{color: C.white, fontWeight: 900, fontSize: 60, marginBottom: 30}}>
        <Hi text={s.title || "상황별 [[한 줄 정리]]"} color={C.white} hi={C.yellow} />
      </div>
      <div style={{display: "flex", flexDirection: "column", gap: 16}}>
        {items.map((it, i) => {
          const on = i === s.active;
          return (
            <Pop key={i} delay={i * 5} from="left">
              <div style={{display: "flex", alignItems: "center", gap: 24, padding: "11px 28px", borderRadius: 20, background: on ? C.blue : "rgba(255,255,255,0.07)", border: on ? "none" : "1px solid rgba(255,255,255,0.14)"}}>
                <span style={{width: 60, height: 60, borderRadius: 99, background: on ? C.white : C.blue, color: on ? C.blue : C.white, fontWeight: 900, fontSize: 30, display: "flex", alignItems: "center", justifyContent: "center"}}>{i + 1}</span>
                <div style={{flex: 1}}>
                  <div style={{color: C.white, fontWeight: 900, fontSize: 34}}>{it.text}</div>
                  {it.sub ? <div style={{color: on ? "#E6EEFF" : "#A9B0BE", fontWeight: 500, fontSize: 24, marginTop: 4}}>{it.sub}</div> : null}
                </div>
                {it.price ? <span style={{background: C.yellow, color: C.ink, fontWeight: 900, fontSize: 30, padding: "6px 18px", borderRadius: 12}}>{it.price}</span> : null}
              </div>
            </Pop>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// 10) 링크·구독 안내(휴대폰 모양 + 칩)
export const Cta: React.FC<{s: Scene}> = ({s}) => {
  const {durationInFrames} = useVideoConfig();
  const items = s.items || [];
  return (
    <AbsoluteFill style={{background: BG[s.bg || "black"]}}>
      <Pop from="fade" style={{position: "absolute", left: 1100, top: 110, width: 420, height: 840}}>
        <div style={{width: "100%", height: "100%", borderRadius: 60, background: "#F8F9FB", border: "14px solid #22252C", overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.5)"}}>
          <Media src={s.media} fit="cover" style={{width: "100%", height: "100%"}} />
        </div>
      </Pop>
      <div style={{position: "absolute", left: 160, top: 300, display: "flex", flexDirection: "column", gap: 26}}>
        {s.title ? (
          <div style={{fontFamily: font, fontWeight: 900, fontSize: 66, color: C.white, maxWidth: 820, lineHeight: 1.2}}>
            <Hi text={s.title} color={C.white} hi={C.yellow} />
          </div>
        ) : null}
        {items.map((it, i) => (
          <Pop key={i} delay={stepDelay(i, items.length, durationInFrames)} from="left">
            <Chip text={it.text} size={34} accent={it.tag === "red" ? C.red : C.blue} />
          </Pop>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const LAYOUTS: Record<string, React.FC<{s: Scene}>> = {
  spotlight: BuyingGuide, lineup: BuyingGuide, switches: BuyingGuide, meter: BuyingGuide,
  footage: Footage,
  hero: Hero,
  title: TitleLayout,
  features: Features,
  vs: Vs,
  price: Price,
  cons: Cons,
  checklist: Checklist,
  summary: Summary,
  cta: Cta,
  model3d: Model3D, // 코드로 만든 3D 제품 장면
  linkcta: LinkCta, // 할인 쿠폰·최저가 링크 → 설명란·고정 댓글 안내(기준 영상 46~55초)
};
