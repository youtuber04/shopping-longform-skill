---
name: V1.0 쇼핑롱폼
description: 제품 카테고리 하나(예 건조기·로봇청소기·에어프라이어)를 받아 「2026 ○○ 추천 TOP5」 16:9 롱폼(10~13분)을 처음부터 유튜브 업로드까지 자동으로 만든다. 쿠팡 파트너스 API 로 후보 상품·가격·사진을 모으고, 가격 오름차순 상황별 1등 5개를 골라 기준 영상(youtu.be/fW0iOeYJRFo 건조기 TOP5) 공식대로 대본(상황 공감 → 제품·가격 → 앞 번호와 가격 차이 → 핵심 기능 → 솔직한 단점+해결 → 추천 대상)을 쓰고, 구글 TTS Charon 내레이션, 파랑·흰·검정 모션그래픽 + 제조사 공식 영상으로 Remotion 렌더, 쿠팡 파트너스 링크(API 자동)·네이버 쇼핑커넥트 링크(미리 발급한 목록에서 자동)를 제목·설명란·고정댓글에 넣어 유튜브 Data API v3 로 올리고 댓글을 단 뒤 브라우저로 고정한다. "쇼핑롱폼", "TOP5 추천 영상", "제품 비교 롱폼", "/V1.0 쇼핑롱폼" 요청에 쓴다. 사용자에게 보이는 글은 한국어만.
---

# V1.0 쇼핑롱폼 — 제품 TOP5 비교 롱폼 완전 자동화

기준 영상 분석: `references/reference_analysis.md` (먼저 읽는다 — 대본 공식·화면 스타일·설명란 틀이 다 있다)

**보고는 처음부터 끝까지 한국어.** 사용자에게 묻지 않고 끝까지 진행한다(카테고리를 안 줬을 때만 묻는다).

## 0. 준비물 (처음 한 번)
| 항목 | 위치 |
|---|---|
| 쿠팡 파트너스 키 | 스킬 폴더 `.env.local` 에 `COUPANG_ACCESS_KEY=` `COUPANG_SECRET_KEY=` (또는 `~/.claude/shoplong.env`) |
| 네이버 쇼핑커넥트 링크 목록 | 스킬 폴더 또는 `~/.claude/naver_links.json` (형식: `examples/naver_links_example.json`) |
| 내레이션 | 돈벌자 홈페이지 서버 구글 TTS Charon — `site_tts.py` 와 연결 값 `.env.local` 이 있는 스킬 폴더(자동 탐색, `SHOPLONG_TTS_DIR` 로 지정 가능) |
| 유튜브 | `~/.claude/youtube_oauth/client_secret.json` + `python scripts/yt_upload.py --auth --channel <채널별칭>` 로 한 번 허용 → `token_shoplong_<채널>.json` (업로드+댓글 권한) |
| Remotion | `remotion/` 에서 `npm install` (render.py 가 없으면 자동) |
| 기타 | python 3.10+, `pip install google-api-python-client google-auth-oauthlib`, ffmpeg, yt-dlp, Node 18+ |

기본 채널 별칭: `~/.claude/shoplong.env` 의 `SHOPLONG_CHANNEL=<채널 이름>` (있으면 `--channel` 생략 가능, 이 PC 전용이라 저장소에 안 올라감)

작업 폴더 `OUT` = `~/Desktop/쇼핑롱폼/<YYYYMMDD>_<카테고리>` 로 만든다.

## 1. 카테고리·후보 상품
1. 카테고리가 없으면 계절·검색량 기준으로 2~3개 제안 후 하나 고른다(예 12월: 가습기·전기요·건조기·제습기).
2. 가격대가 다른 검색어 4~5개로 후보를 모은다:
   `python scripts/find_products.py OUT "건조기" --queries "미니 건조기" "건조기 9kg" "건조기 20kg" "비스포크 건조기"`
   (쿠팡 검색 API 는 시간당 호출 제한이 있다 — 검색어는 5개 이내)
3. WebSearch 로 카테고리 "추천·순위·후기" 를 보고 실제 많이 팔리는 모델·모델명·핵심 스펙·대표 불만을 확인한다(브랜드 공식 스펙 우선, 수치는 2곳 이상 교차).
4. **가격 사다리 5개**를 고른다: 원룸/입문 → 한 단계 위 → 방식이 바뀌는 중급 → 가족용 → 최상위. 같은 브랜드 3개 이상 금지, 품절·로켓 아닌 해외구매 제외.
5. `OUT/products.json` 작성(가격 오름차순):
```json
[{"name": "미닉스 미니건조기 PRO플러스 3.5kg", "short": "미닉스 PRO+ 3.5kg", "model": "MNMD-120G",
  "price": 239000, "price_text": "23만 원대", "coupang_url": "https://www.coupang.com/vp/products/…",
  "for_who": "혼자 사는 원룸·오피스텔에서 배수 호스 없이 수건·속옷을 매일 말리고 싶은 분",
  "summary_line": "배수 호스 없이 원룸에서 수건·속옷만 매일 깔끔하게 말리고 싶다면",
  "image": "media/p1.jpg", "official_video_query": "미닉스 미니건조기 프로플러스"}]
```
   `coupang_url` 은 candidates.json 의 `url`(이미 제휴 추적 주소) 그대로 써도 된다.

## 2. 링크 자동 생성 (제목·설명란·고정댓글용)
`python scripts/make_links.py OUT`
- **쿠팡**: 파트너스 API deeplink 로 `https://link.coupang.com/a/…` 짧은 링크 자동 생성.
- **네이버 쇼핑커넥트**: 네이버는 쇼핑커넥트 링크 발급 API 를 공개하지 않는다(2026-12 확인). 그래서
  - `naver_links.json` 에 있는 링크를 모델명·이름으로 자동 매칭해 넣는다.
  - 없는 제품은 사용자가 Claude in Chrome 을 연결해 두었다면: 브랜드커넥트(https://brandconnect.naver.com) 쇼핑커넥트 화면에서 그 상품을 검색 → **[링크 발급]** → 나온 `naver.me` 링크를 `naver_links.json` 에 추가 → make_links.py 다시 실행. (사용자가 로그인해 둔 화면에서 버튼만 누른다. 로그인·비밀번호 입력은 하지 않는다.)
  - 그래도 없으면 그 제품은 쿠팡 링크만 넣는다(기준 영상도 5개 중 2개만 네이버).

## 3. 대본 (scenes.json)
`references/reference_analysis.md` 2장의 공식을 **그대로** 따른다. 길이 10~13분 = 4,200~5,200자.
- 구성: 인트로(60~75초) → 1~5번(각 100~140초, 뒤로 갈수록 길게) → 상황별 한 줄 정리(60~75초).
- 필수 문장: 인트로 "할인 쿠폰이랑 최저가 링크는요, 설명란이랑 고정 댓글에 순서대로 걸어 둘게요" / 3번 뒤 "딱 10초만 더 들어 보세요" 반전 + 구독 요청 / 정리 직전 링크 재안내 + "카드 할인이나 쿠폰 혜택이 언제 빠질지 몰라요" / 끝 "댓글로 예산과 고민 남겨 주세요".
- 말투: 친근한 해요체, 한 문장 25~45자, 숫자는 "23만 원대" 처럼 반올림. 확인 안 된 수치·"1위" 단정 금지(사실만). 비교 광고 문구로 경쟁 제품 비방 금지.
- 문장(또는 짧은 두 문장)마다 장면 하나. 장면 필드(`remotion/src/types.ts`):
  - `caption` 자막 원문 / `tts` 읽기용(영어·숫자 한글로: "3.5kg"→"삼 점 오 킬로", "PTC"→"피티씨") / `chapter`("1. 미닉스 미니건조기 PRO플러스 3.5kg" 등, 그 구간 첫 장면에만)
  - `layout` 10종: `footage` `hero` `title` `features` `vs` `price` `cons` `checklist` `summary` `cta`
  - `bg`: white / blue / black / stage, `badge`: "1|미닉스 PRO+ 3.5kg"(제품 구간 내내)
  - `title` 의 `[[강조]]` 는 파랑(어두운 배경은 노랑), `items` 는 칩·카드 목록, `price` 노란 가격 배지
- 화면 배정 규칙(기준 영상 비율): 실사 footage 약 35% / 모션 카드 약 65%. 같은 layout 3번 연속 금지, 배경색은 2~3장면마다 바꾼다. 제품 첫 등장 = `hero`(+price), 가격 언급 = `price`, 단점 = `cons`, 앞 번호와 비교 = `vs`, 기능 나열 = `features`/`checklist`, 정리 = `summary`(`active` 로 현재 줄), 링크 안내 = `cta`.
- 예시: `examples/scenes_example.json`

## 4. 화면 소스
`OUT/media/` 에 모은다. **AI 생성 사진·영상은 쓰지 않는다**(실제 제품만).
1. 제품 사진: candidates 의 쿠팡 대표 사진(find_products.py 가 받음) + 제조사 공식 상세 이미지.
2. 공식 영상: 제조사 유튜브 채널(삼성전자·LG전자·브랜드 공식)의 광고·제품 소개 영상을 yt-dlp 로 받아 `media/p<번호>_ad.mp4`.
   `yt-dlp -f "bv*[height<=1080][ext=mp4]" --no-audio -o "OUT/media/p1_ad.%(ext)s" "ytsearch5:<official_video_query> 광고"` → 채널이 공식인지 확인하고 아닌 건 지운다.
   다른 리뷰 유튜버 영상·얼굴은 쓰지 않는다. 화면 속 자막·로고가 크게 보이는 구간은 피하고 `start` 로 깨끗한 구간을 고른다.
3. 6초 간격 장면 시트(`ffmpeg -vf fps=1/6,scale=480:-1,tile=6x5`)로 눈으로 확인하고 장면별 `media`/`start` 를 넣는다. 한 소스의 같은 구간 반복 금지.
4. 배경음악: 저작권 없는 밝은 곡(`OUT/audio/bgm.mp3`, `bgmVolume` 0.05~0.07). 계속 깔리는 바람·환경음 효과음 금지.

## 5. 내레이션
`python scripts/tts_scenes.py OUT` → `audio/001.wav…`, 각 장면 `dur` 자동 기록(문장 뒤 0.25초 쉼). 전체 길이가 10분 미만이면 대본을 늘린다.

## 6. 렌더·검수
1. `python scripts/render.py OUT --still 60,3000,9000,15000` → 정지 화면을 Read 로 직접 본다(글 넘침·겹침·빈 화면).
2. `python scripts/render.py OUT` → `OUT/final.mp4`. **1초 이상 멈춘 곳 0곳**이어야 한다(있으면 그 장면 media 교체).
3. 6초 간격 시트로 전체 훑기 + 시작·중간·끝 10초씩 소리 확인(내레이션·배경음 크기).
4. 썸네일 `OUT/thumbnail.jpg`(1280x720): 파란 배경 + 5개 제품 사진 가격 순 + 큰 글 「○○ TOP5」 + 노란 「모르고 사면 손해」. Remotion still 로 만들거나 PIL 로 합성.

## 7. 제목·설명란·고정댓글 → 업로드
1. `OUT/meta_input.json` 작성(형식은 `scripts/make_meta.py` 머리말) → `python scripts/make_meta.py OUT`
   → `upload/title.txt`, `description.txt`(링크·타임스탬프 포함), `pinned_comment.txt`(링크 블록), `tags.json`
   - 링크 블록 맨 위 공정위 문구: 네이버 링크가 하나라도 있으면 「이 영상은 네이버브랜드, 쿠팡파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다.」, 쿠팡만이면 쿠팡 문구.
2. `python scripts/yt_upload.py OUT --privacy unlisted` (채널은 SHOPLONG_CHANNEL, 다르면 `--channel <이름>`)
   - 업로드 + 썸네일 + 유료 광고 포함 표시 + **링크 댓글 자동 작성**.
   - 일부공개 영상에 댓글이 막히면(`comment_error`) 공개 전환 뒤 `--comment-only <영상id>`.
3. **댓글 고정**: 유튜브 API 에는 고정 기능이 없다. Claude in Chrome(또는 내장 브라우저, 사용자가 그 채널로 로그인된 상태)으로 영상 페이지를 열어 내 댓글의 ⋮ → **고정** → 확인. 로그인 화면이 나오면 사용자에게 로그인해 달라고 하고 기다린다.
4. 보고(한국어): 영상 주소, 길이, 제품 5개·가격, 네이버/쿠팡 링크 개수, 댓글 고정 여부, 멈춤 0곳 확인 결과.

## 하지 말 것
- AI 생성 제품 이미지, 다른 리뷰어 영상·얼굴, 확인 안 된 수치, 가격 단정("최저가 보장").
- 설명란·댓글에 링크 없는 제품 남기기(make_meta.py 가 막는다).
- 비밀값(쿠팡 키·토큰·연결 값)을 채팅·로그·깃허브에 내보내기. `.env*`, `token*.json` 은 저장소에 올리지 않는다(.gitignore).
