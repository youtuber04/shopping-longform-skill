// scenes.json 형식 (scripts/render.py 가 remotion/src/props.json 으로 복사)
export type Item = {text: string; sub?: string; icon?: string; ok?: boolean; price?: string; tag?: string};

export type Scene = {
  id: number | string;
  layout:
    | "footage" // 화면 가득 실사(공식 광고·사용 장면) + 떠 있는 칩
    | "hero" // 따뜻한 무대 조명 위 제품 + 위 제목 알약 + 왼쪽 칩 목록
    | "title" // 큰 제목(강조 단어 파랑) + 아이콘 상자들
    | "features" // 왼쪽 기능 카드 세로 + 오른쪽 사진/영상
    | "vs" // 좌우 비교(✕ / ✓)
    | "price" // 노란 가격 배지 + 제품
    | "cons" // 「솔직히 아쉬운 점」 + 목록 + 제품
    | "checklist" // 번호 목록(01·02·03) + 사진
    | "summary" // 5개 제품 한 줄 정리 표(현재 줄 강조)
    | "cta" // 설명란·고정댓글 링크 / 구독 안내
    | "linkcta" // 할인 쿠폰·최저가 링크는 설명란·고정 댓글에(휴대폰 + 왼쪽 글 순서 등장) — images·phoneTitle 사용
    | "model3d"; // 코드로 모델링한 3D 제품(돌려 보기·분해·열판 vs IH·고압/무압·기압 비교)
  bg?: "white" | "blue" | "black" | "stage";
  audio?: string; // public 기준 경로 (audio/001.wav)
  dur: number; // 초 (tts_scenes.py 가 채움)
  fixedFrame?: boolean; // 설명 영상의 외부 카메라와 내부 미디어 확대 차단
  caption: string; // 아래 자막(원문). 길면 자동으로 끊어 보여 줌
  badge?: string; // 왼쪽 위 「1번 미닉스 PRO+ 3.5kg」 → "1|미닉스 PRO+ 3.5kg"
  media?: string; // 사진(png/jpg/webp) 또는 영상(mp4/webm) — public 기준 경로
  media2?: string; // 두 번째 사진/영상(vs·footage 분할)
  start?: number; // 영상 소스 시작 초
  images?: string[]; // linkcta 휴대폰 속 제품 사진
  phoneTitle?: string; // linkcta 휴대폰 맨 위 제목
  rate?: number; // 영상 재생 속도(후킹 클립을 내레이션 길이에 맞출 때, 예 0.92)
  start2?: number;
  title?: string; // 큰 제목. [[강조]] 는 파랑(어두운 배경에선 노랑) 강조
  kicker?: string; // 제목 위 작은 알약
  items?: Item[];
  left?: {title: string; items?: Item[]; media?: string; good?: boolean};
  right?: {title: string; items?: Item[]; media?: string; good?: boolean};
  price?: string; // "23만 원대"
  chips?: {text: string; x: number; y: number}[]; // footage 위 떠 있는 칩(x,y = 0~1)
  active?: number; // summary 에서 강조할 줄(0부터)
  model3d?: {mode: "spin" | "explode" | "heat" | "pressure" | "gauge"; cooker?: string | object; cooker2?: string | object; cover?: boolean; high?: string; low?: string};
};

export type Props = {
  fps: number;
  bgm?: string;
  bgmVolume?: number;
  scenes: Scene[];
};
