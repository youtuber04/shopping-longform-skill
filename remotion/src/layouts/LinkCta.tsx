// 「할인 쿠폰·최저가 링크는 설명란·고정 댓글에 순서대로」 안내 화면 (기준 영상 46~55초 구성)
// 검은 배경 + 가운데 휴대폰(영상 제목·제품 줄·설명란 카드·고정 댓글 카드) + 왼쪽 글이 하나씩 등장
import React from "react";
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {Scene} from "../types";
import {BG, C, font} from "../theme";
import {Pop} from "../parts";

export const LinkCta: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const {durationInFrames: D} = useVideoConfig();
  const imgs: string[] = (s as any).images || [];
  const at = (r: number) => Math.round(D * r);
  // 왼쪽 글 등장 시점(장면 길이 비율)
  const T = {coupon: at(0.08), lowest: at(0.18), desc: at(0.32), pinned: at(0.42), order: at(0.52)};
  const descOn = f >= T.desc;
  const pinOn = f >= T.pinned;
  const glow = (on: boolean) => (on ? `0 0 0 4px ${C.blue}, 0 10px 30px rgba(31,107,255,0.45)` : "0 4px 12px rgba(0,0,0,0.08)");
  const phoneY = interpolate(f, [0, D], [20, -20]);
  return (
    <AbsoluteFill style={{background: BG.black, fontFamily: font}}>
      {/* 왼쪽 글 */}
      <div style={{position: "absolute", left: 300, top: 300, display: "flex", flexDirection: "column", gap: 26}}>
        <Pop delay={T.coupon} from="left">
          <span style={{display: "inline-flex", alignItems: "center", gap: 12, background: C.white, color: C.ink, borderRadius: 999, padding: "10px 26px", fontWeight: 900, fontSize: 40}}>
            <span style={{color: C.red}}>🎟</span>할인 쿠폰
          </span>
        </Pop>
        <Pop delay={T.lowest} from="left">
          <span style={{fontWeight: 900, fontSize: 56, color: C.white}}>
            <span style={{color: "#4D8DFF"}}>최저가</span> 링크
          </span>
        </Pop>
        <Pop delay={T.desc} from="left">
          <span style={{display: "inline-block", background: C.blue, color: C.white, borderRadius: 14, padding: "8px 24px", fontWeight: 900, fontSize: 44}}>설명란</span>
        </Pop>
        <Pop delay={T.pinned} from="left">
          <span style={{display: "inline-flex", alignItems: "center", gap: 16, fontWeight: 900, fontSize: 44, color: C.white}}>
            <span style={{width: 70, height: 4, background: C.red, display: "inline-block"}} />고정 댓글
          </span>
        </Pop>
        <Pop delay={T.order} from="left">
          <span style={{display: "inline-block", background: C.yellow, color: C.ink, borderRadius: 10, padding: "6px 20px", fontWeight: 900, fontSize: 44}}>순서대로</span>
        </Pop>
      </div>

      {/* 휴대폰 */}
      <Pop from="scale" style={{position: "absolute", left: 1010, top: 70 + phoneY, width: 470, height: 940}}>
        <div style={{width: "100%", height: "100%", borderRadius: 64, background: "#F6F7F9", border: "14px solid #1D2026", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", overflow: "hidden", position: "relative"}}>
          <div style={{position: "absolute", top: 14, left: "50%", marginLeft: -60, width: 120, height: 30, borderRadius: 20, background: "#1D2026"}} />
          <div style={{padding: "64px 22px 0"}}>
            <div style={{textAlign: "center", fontWeight: 900, fontSize: 30, color: C.ink}}>{(s as any).phoneTitle || "제품 비교"}</div>
            <div style={{display: "flex", justifyContent: "center", gap: 6, marginTop: 14}}>
              {imgs.map((m, i) => (
                <div key={i} style={{width: 62, height: 62, borderRadius: 14, background: C.white, overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,0.12)"}}>
                  <Img src={staticFile(m)} style={{width: "100%", height: "100%", objectFit: "contain"}} />
                </div>
              ))}
            </div>
            <div style={{marginTop: 18, fontWeight: 700, fontSize: 20, color: C.ink, lineHeight: 1.35}}>{s.title || ""}</div>
            <div style={{marginTop: 8, fontSize: 16, color: C.gray}}>조회수 · 구독</div>
            {/* 설명란 카드 */}
            <div style={{marginTop: 18, background: C.white, borderRadius: 18, padding: "16px 18px", boxShadow: glow(descOn), transform: `scale(${descOn ? 1.03 : 1})`}}>
              <span style={{background: C.blue, color: C.white, fontSize: 15, fontWeight: 900, borderRadius: 8, padding: "3px 10px"}}>설명란</span>
              <div style={{marginTop: 10, fontSize: 18, fontWeight: 700, color: C.ink}}>할인 쿠폰 · 최저가 링크</div>
              {["①", "②", "③"].map((n, i) => (
                <div key={i} style={{marginTop: 6, fontSize: 15, color: C.gray}}>{n} 🔗 쿠팡 link.coupang.com/…</div>
              ))}
            </div>
            {/* 고정 댓글 카드 */}
            <div style={{marginTop: 14, background: C.white, borderRadius: 18, padding: "16px 18px", boxShadow: glow(pinOn), transform: `scale(${pinOn ? 1.03 : 1})`}}>
              <div style={{fontSize: 15, fontWeight: 900, color: C.red}}>📌 고정 댓글</div>
              <div style={{marginTop: 8, fontSize: 16, fontWeight: 700, color: C.ink}}>①~⑥ 순서대로 최저가 링크</div>
            </div>
          </div>
        </div>
      </Pop>
    </AbsoluteFill>
  );
};
