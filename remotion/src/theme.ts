export const font = "PretendardSub, sans-serif";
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
