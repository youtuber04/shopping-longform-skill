// 기준 영상(건조기 TOP5) 색: 파랑·흰·검정 3가지 배경 + 노란 가격 강조 + 빨간 경고
import {loadFont} from "@remotion/google-fonts/NotoSansKR";

export const font = loadFont("normal", {
  subsets: ["korean", "latin"],
  weights: ["500", "700", "900"],
  ignoreTooManyRequestsWarning: true,
}).fontFamily;

export const C = {
  blue: "#1F6BFF",
  blueDeep: "#0B4FE0",
  blueSoft: "#E8F0FF",
  white: "#FFFFFF",
  paper: "#F3F5F8",
  ink: "#16181D",
  gray: "#7A8190",
  black: "#0B0C0F",
  yellow: "#FFD43B",
  red: "#FF4D4F",
  green: "#22C55E",
};

export const BG: Record<string, string> = {
  white: `radial-gradient(ellipse at 50% 40%, #FFFFFF 0%, ${C.paper} 70%, #E6E9EF 100%)`,
  blue: `radial-gradient(ellipse at 50% 30%, #3F86FF 0%, ${C.blue} 45%, ${C.blueDeep} 100%)`,
  black: `radial-gradient(ellipse at 50% 35%, #23262D 0%, ${C.black} 75%)`,
  stage: `radial-gradient(ellipse at 50% 85%, #F2B46A55 0%, #3A2A1C 35%, #121212 80%)`,
};

export const isDark = (bg?: string) => bg === "blue" || bg === "black" || bg === "stage";
