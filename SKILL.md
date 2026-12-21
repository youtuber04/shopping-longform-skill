---
name: V1.0 쇼핑롱폼
description: 쿠팡 가전·디지털 카테고리(예 전기밥솥·가습기·TV·노트북)에서 10만 원 이상·쿠팡 파트너스 링크가 만들어지는 제품만 골라 「2026 ○○ 추천 TOP5」·「쿠쿠 vs 쿠첸」 같은 여러 제품 비교/VS 대결 16:9 롱폼(10~13분)을 (소싱 기준 채널 youtube.com/@뭐-살랩) 처음부터 유튜브 업로드까지 자동으로 만든다. 쿠팡 파트너스 API 로 후보 상품·가격·사진을 모으고, 가격 오름차순 상황별 1등 5개를 골라 기준 영상(youtu.be/fW0iOeYJRFo 건조기 TOP5) 공식대로 대본(상황 공감 → 제품·가격 → 앞 번호와 가격 차이 → 핵심 기능 → 솔직한 단점+해결 → 추천 대상)을 쓰고, 돈벌자 홈페이지 관리자 구글 TTS Kore(여성) 내레이션, 파랑·흰·검정 모션그래픽 + 제조사 공식 영상으로 Remotion 렌더, 쿠팡 파트너스 링크(API 자동, 위)·네이버 쇼핑커넥트 링크(같은 상품이 있을 때만, 아래)를 설명란·고정댓글에 넣어 유튜브 Data API v3 로 올리고 댓글을 단 뒤 브라우저로 고정한다. "쇼핑롱폼", "TOP5 추천 영상", "제품 비교 롱폼", "/V1.0 쇼핑롱폼" 요청에 쓴다. 사용자에게 보이는 글은 한국어만.
---

# V1.0 쇼핑롱폼 — 제품 TOP5 비교 롱폼 완전 자동화

기준 영상 분석: `references/reference_analysis.md` (먼저 읽는다 — 대본 공식·화면 스타일·설명란 틀이 다 있다)

**보고는 처음부터 끝까지 한국어.** 사용자에게 묻지 않고 끝까지 진행한다(카테고리를 안 줬을 때만 묻는다).

## 0. 준비물 (처음 한 번)
| 항목 | 위치 |
|---|---|
| 쿠팡 파트너스 키 | 스킬 폴더 `.env.local` 에 `COUPANG_ACCESS_KEY=` `COUPANG_SECRET_KEY=` (또는 `~/.claude/shoplong.env`) |
| 네이버 쇼핑커넥트 링크 목록 | 스킬 폴더 또는 `~/.claude/naver_links.json` (형식: `examples/naver_links_example.json`) |
| 내레이션 | 돈벌자 홈페이지 관리자 구글 TTS **Kore(여성)** — `site_tts.py` 와 연결 값 `.env.local` 이 있는 스킬 폴더(자동 탐색, `SHOPLONG_TTS_DIR` 로 지정 가능) |
| 유튜브 | `~/.claude/youtube_oauth/client_secret.json` + `python scripts/yt_upload.py --auth --channel <채널별칭>` 로 한 번 허용 → `token_shoplong_<채널>.json` (업로드+댓글 권한) |
| Remotion | `remotion/` 에서 `npm install` (render.py 가 없으면 자동) |
| 기타 | python 3.10+, `pip install google-api-python-client google-auth-oauthlib`, ffmpeg, yt-dlp, Node 18+ |

기본 채널 별칭: `~/.claude/shoplong.env` 의 `SHOPLONG_CHANNEL=<채널 이름>` (있으면 `--channel` 생략 가능, 이 PC 전용이라 저장소에 안 올라감)

작업 폴더 `OUT` = `~/Desktop/쇼핑롱폼/<YYYYMMDD>_<카테고리>` 로 만든다.

## 1. 소싱 (사용자 지정 2026-12-21 — 이 순서를 반드시 지킨다)
기준 채널: https://www.youtube.com/@뭐-살랩/videos (기준 영상도 이 채널). 분석은 `references/reference_analysis.md` 6장.

**소싱 규칙**
- 카테고리: **쿠팡 가전·디지털** 만(주방가전·생활가전·계절가전·TV/모니터·노트북/태블릿·음향·웨어러블). 생활용품·식품·패션 금지.
- 구도: **여러 제품 비교 / VS 대결** (사용자 추가 2026-12-21: **VS·비교가 안 되는 상품은 상품 1개로 영상 1편**도 된다 — 그때는 「이 제품 사도 될까?」형: 누구에게 맞나 → 핵심 기능 → 솔직한 단점 → 비슷한 가격대 대안 한 줄 → 결론. 링크도 그 1개 제품만, 10만 원 이상·쿠팡 파트너스 링크 가능 규칙은 같다) — ① 가격대별 TOP5(입문 → 끝판왕) ② 브랜드 VS(쿠쿠 vs 쿠첸, 삼성 vs LG) ③ 방식 VS(온수매트 vs 탄소매트, 가열식 vs 초음파) ④ 계급도(입문~플래그십 서열) ⑤ 가격 폭락·가격 역전 중 하나를 고른다.
- 가격: **최소 10만 원 이상** 상품만(`find_products.py --min-price 100000` 기본값, `make_meta.py` 가 한 번 더 막음).
- **1순위**: 쿠팡 파트너스 링크가 만들어지는 상품만 — find_products.py 가 후보마다 딥링크를 미리 만들어 보고 실패한 상품은 버린다.
- **2순위**: 그 상품이 네이버 쇼핑커넥트에도 있으면 쇼핑커넥트 링크를 만들어 추가(2장). 없으면 쿠팡만.

**순서**
1. 카테고리가 없으면 계절·검색량·기준 채널 조회수 기준으로 고른다(12~2월: 온풍기·가습기·전기매트·욕실온풍기·건조기 / 3~5월: 공기청정기·로봇청소기·노트북 / 6~8월: 에어컨·제습기·선풍기 / 9~11월: 김치냉장고·TV·밥솥). 기준 채널에서 이미 크게 뜬 카테고리(PTC 온풍기 20만·AI 안경 12만·QHD 모니터 7만)를 우선.
2. 브랜드·가격대·방식이 다른 검색어 4~5개로 후보를 모은다:
   `python scripts/find_products.py OUT "전기밥솥" --queries "쿠쿠 IH 압력밥솥" "쿠첸 IH 압력밥솥" "쿠쿠 6인용 밥솥" "쿠첸 10인용"`
   (쿠팡 검색 API 는 시간당 호출 제한이 있다 — 검색어는 5개 이내. 결과 = 10만 원 이상 + 링크 생성 성공 상품만)
3. WebSearch 로 카테고리 "추천·순위·후기·비교" 를 보고 실제 많이 팔리는 모델·모델명·핵심 스펙·대표 불만을 확인한다(브랜드 공식 스펙 우선, 수치는 2곳 이상 교차).
4. 5개(VS 영상은 브랜드별 2~3개씩)를 고른다: 가격 사다리가 고르게, 같은 브랜드 3개 이상 금지(VS 제외), 품절·해외구매 제외.
5. `OUT/products.json` 작성(가격 오름차순):
```json
[{"name": "미닉스 미니건조기 PRO플러스 3.5kg", "short": "미닉스 PRO+ 3.5kg", "model": "MNMD-120G",
  "price": 239000, "price_text": "23만 원대", "coupang": "https://link.coupang.com/a/…(candidates 의 값)", "coupang_url": "https://www.coupang.com/vp/products/…",
  "for_who": "혼자 사는 원룸·오피스텔에서 배수 호스 없이 수건·속옷을 매일 말리고 싶은 분",
  "summary_line": "배수 호스 없이 원룸에서 수건·속옷만 매일 깔끔하게 말리고 싶다면",
  "image": "media/p1.jpg", "official_video_query": "미닉스 미니건조기 프로플러스"}]
```
   `coupang` 은 candidates.json 에서 이미 만든 파트너스 링크를 그대로 옮긴다(없으면 `coupang_url` 을 주면 make_links.py 가 만든다).

## 2. 링크 자동 생성 (설명란·고정댓글용 — 쿠팡 위, 네이버 아래)
`python scripts/make_links.py OUT`
- **쿠팡(필수)**: 파트너스 API deeplink 로 `https://link.coupang.com/a/…` 짧은 링크. 링크가 없으면 그 제품은 다른 후보로 바꾼다(make_meta.py 가 막음).
- **네이버 쇼핑커넥트(있을 때만)**: 네이버는 쇼핑커넥트 링크 발급 API 를 공개하지 않는다(2026-12 확인). 그래서 제품마다
  1. `naver_links.json` 에 있으면 모델명·이름으로 자동 매칭.
  2. 없으면 Claude in Chrome(사용자가 로그인해 둔 브라우저)으로 브랜드커넥트(https://brandconnect.naver.com) → 쇼핑커넥트 상품 찾기에서 **모델명으로 검색** → 같은 모델이 있으면 **[링크 발급]** → 받은 `naver.me` 링크를 `naver_links.json` 에 `{"name","model","url"}` 로 추가 → make_links.py 다시 실행. 로그인 화면이면 사용자에게 로그인을 부탁하고 기다린다(비밀번호 입력 금지).
  3. 같은 모델이 없으면 그 제품은 쿠팡 링크만.
- 설명란·고정댓글 배치: 제품마다 `🔗 쿠팡 …` 줄이 **위**, `🔗 네이버 …` 줄이 **아래**(make_meta.py 가 이 순서로 만든다).

## 3. 대본 (scenes.json)
VS 영상이면 `references/reference_analysis.md` 6장의 VS 대본 순서를 쓴다. 제목은 6장 제목 틀 중 구도에 맞는 것.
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


### 4-1. 코드로 만든 3D 제품 장면 (2026-12-21 사용자 지시 — 중간중간 삽입)
- Three.js + @remotion/three 로 제품을 **코드로만 모델링**(사진·영상 소스 없음): `remotion/src/layouts/Model3D.tsx`.
- layout `model3d` + `model3d: {mode, cooker, cooker2?, cover?, high?, low?}`
  - `spin` 돌려 보기(+왼쪽 칩 items) / `explode` 뚜껑 열림·내솥(·`cover:true` 분리형 커버) 빠져나옴 / `heat` 열판 vs IH 두 대 투명 단면(left/right 글) / `pressure` 고압→무압 다이얼+김 / `gauge` 두 대 기압 비교(left/right 글)
  - 색·모양은 `COOKERS` 에 제품별로 추가(사진 보고 body·band·top·display 색, shape round/egg/cyl, pot coat/steel). 새 카테고리(에어프라이어·가습기 등)는 같은 방식으로 옆모습 점(PROFILES)만 새로 만든다.
- 배정: 영상 전체의 약 10%(10분에 10~12장면). 공식 영상이 없는 제품, 방식 설명(열판 vs IH, 고압·무압), 내솥·커버·분리 구조 설명 문장에 쓴다. 화면 오른쪽 아래에 「3D 이해를 돕기 위한 그래픽 · 실제 제품과 다를 수 있음」 자동 표기.
- 렌더 설정: remotion.config.ts 의 `setChromiumOpenGlRenderer("angle")` 필수(없으면 3D 가 검게 나옴).


### 썸네일·배경음악은 제미나이 (2026-12-21 사용자 지시)
- **썸네일(사용자 승인 2026-12-21 — 앞으로 이 방식 고정)**: 요청문 틀·확인 목록은 `references/thumbnail_prompt.md`, 승인 예시는 `examples/thumbnail_approved_20261221.jpg`. 내장 브라우저의 gemini.google.com → [+] → 「이미지 생성하기」(나노 바나나 3)에 글로만 요청한다(파일 첨부는 이 환경에서 안 됨 — 붙여넣기·로컬 서버 모두 막힘). 요청문에 '나노 바나나' 같은 도구 이름을 쓰지 말 것(그림에 글자로 들어감).
  - 채널 톤앤매너: **흰 배경 + 파란색**(초록 금지). 밝은 흰 스튜디오·흰 대리석 상판, 제품 6대 나란히, 가운데 파란 번개 + 파란 'VS', 제품 위 **파란 말풍선 태그(흰 글씨: 브랜드+가격)**, 아래 두 줄 큰 제목 — 1줄 진한 남색, 2줄 선명한 파랑(#1F6BFF), 두꺼운 흰 테두리. 제품마다 몸통 색·띠·표시창·다이얼 모양을 글로 자세히 적어 실제 제품과 닮게.
  - 받기: 이미지 ⋯ → 다운로드(또는 큰 그림 주소 끝을 `=s0-d` 로 바꿔 다른 탭에서 열기) → `~/Downloads/*.tmp` 로 들어옴 → OUT/thumbnail.jpg(1280x720) → `yt_upload.py` 가 올림(이미 올린 영상은 thumbnails().set).
- **배경음악**: 같은 제미나이 → [+] → 「음악 만들기」, 길이 **표준**(약 3분, 최대), 보컬 **연주곡**. 요청문: 내레이션 밑 배경, 70~82 BPM, 큰 킥·스네어 없음, 일정한 음량, 목소리·허밍·코러스 없음. 받기: 페이지의 video 주소를 다른 탭에서 열면 다운로드됨(mp4 → ffmpeg 로 소리만). 제미나이 곡은 원래 음량이 커서(-13 LUFS) 영상에는 bgmVolume 을 낮게(0.03 안팎) 넣는다.


### 4-2. 0~15초 후킹 = 구글 Flow Omni 1.2 실사 영상 (2026-12-21 사용자 지시)
- 첫 15~20초(인트로 첫 4~5문장)는 **구글 Flow(flow.google.com, 이미 로그인)** 에서 만든 실사풍 제품 영상으로 채운다. Claude 코드로는 실사 영상을 못 만들기 때문.
- Flow 무료 하루 50크레딧: **Omni 1.2 Flash · 720p · 16:9 · x1** 로 **10초(30크레딧) 1개 + 5초(15크레딧) 1개 = 15초(45크레딧)**. 최소 15초, 크레딧이 남으면 30초까지(15초 두 개 이어 붙이기)도 가능.
  - 설정: 입력창 오른쪽 「설정 트리거」 → 「동영상」 → 길이 슬라이더(키보드가 안 먹으면 손잡이를 끌기) → 화면 아래 「생성 시 N 크레딧」 확인.
  - 「크레딧 부족」 안내창이 떠도 실제로 생성이 시작되는 경우가 있다 → 목록 카드의 진행 % 를 보고 판단.
  - 프롬프트는 영어로 2~3조각 나눠 입력(한 번에 붙여 넣지 않기). 끝에 "No people's faces, no on-screen text, no music" 를 넣는다. 제품 생김새·색·로고를 글로 자세히.
  - 클립 A(10초) = 인트로 1~3문장(예: 두 제품이 마주 보는 대결 장면·김), 클립 B(5초) = 4~5문장(예: 싼 것과 비싼 것 사이에서 망설이는 손).
- 받기: Flow 탭을 **앞으로 꺼낸 상태에서** 클립 카드 오른쪽 클릭 → 「다운로드」 → `~/Downloads/*.tmp` → `OUT/media/hook/hookA_10s.mp4`, `hookB_5s.mp4`.
- 넣기: 앞 장면들을 `layout: footage`, `media: media/hook/...`, `start` 를 이어서, `rate` = 클립 길이 ÷ 그 장면들의 내레이션 합(예 10/10.9=0.92, 5/6.7=0.75)로 맞춰 정지 없이 끝까지 채운다. 둘째 장면에 `title` 로 「쿠쿠냐, [[쿠첸]]이냐」 같은 짧은 글 하나.
- Flow 의 ✦ 표시(AI 표시)는 지우지 않는다.

## 5. 내레이션
`python scripts/tts_scenes.py OUT` (기본 목소리 **Kore 여성**, 돈벌자 관리자 구글 TTS) → `audio/001.wav…`, 각 장면 `dur` 자동 기록(문장 뒤 0.25초 쉼). 전체 길이가 10분 미만이면 대본을 늘린다.

## 6. 렌더·검수
0. `python scripts/fix_sources.py OUT` — 소스 끝 넘침·같은 구간 중복 자동 보정(바뀐 장면은 다시 눈으로 확인).
   공식 광고 속 **배우·발표자 얼굴, 전화번호 자막** 구간은 쓰지 않는다(제품·밥·손만 나오는 구간).
   시험 렌더: `python scripts/render.py OUT --frames 0-1200` → OUT/test.mp4 (지우고 본 렌더 — OUT 폴더째 묶이므로 큰 파일은 남기지 말 것)
1. `python scripts/render.py OUT --still 60,3000,9000,15000` → 정지 화면을 Read 로 직접 본다(글 넘침·겹침·빈 화면).
2. `python scripts/render.py OUT` → `OUT/final.mp4`. **1초 이상 멈춘 곳 0곳**이어야 한다(있으면 그 장면 media 교체).
3. 6초 간격 시트로 전체 훑기 + 시작·중간·끝 10초씩 소리 확인(내레이션·배경음 크기).
4. 썸네일 `OUT/thumbnail.jpg`(1280x720): **제미나이 나노 바나나 3 로 만든다** — `references/thumbnail_prompt.md` 틀 그대로(흰 배경+파랑, 파란 말풍선 가격 태그, 남색+파랑 두 줄 제목). `scripts/make_thumb.py`(코드 합성)는 제미나이를 못 쓸 때만 예비로.

## 7. 제목·설명란·고정댓글 → 업로드
1. `OUT/meta_input.json` 작성(형식은 `scripts/make_meta.py` 머리말) → `python scripts/make_meta.py OUT`
   → `upload/title.txt`, `description.txt`(링크·타임스탬프 포함), `pinned_comment.txt`(링크 블록), `tags.json`
   - 링크 블록 맨 위 공정위 문구: 네이버 링크가 하나라도 있으면 「이 영상은 네이버브랜드, 쿠팡파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다.」, 쿠팡만이면 쿠팡 문구.
2. `python scripts/yt_upload.py OUT --privacy unlisted` (채널은 SHOPLONG_CHANNEL, 다르면 `--channel <이름>`)
   - 업로드 + 썸네일 + 유료 광고 포함 표시 + **링크 댓글 자동 작성**.
   - 일부공개 영상에 댓글이 막히면(`comment_error`) 공개 전환 뒤 `--comment-only <영상id>`.
3. **댓글 고정**: 유튜브 API 에는 고정 기능이 없다. Claude in Chrome(또는 내장 브라우저, 사용자가 그 채널로 로그인된 상태)으로 영상 페이지를 열어 내 댓글의 ⋮ → **고정** → 확인. 로그인 화면이 나오면 사용자에게 로그인해 달라고 하고 기다린다.
4. 보고(한국어): 영상 주소, 길이, 제품 5개·가격, 네이버/쿠팡 링크 개수, 댓글 고정 여부, 멈춤 0곳 확인 결과.

## 첫 제작 교훈 (2026-12-21 쿠쿠 vs 쿠첸 밥솥)
- 상품명만 보고 방식을 단정하지 말 것: 「트윈프레셔 더 라이트」는 IH 가 아니라 열판, 「Full Stainless」는 내솥이 아니라 분리형 커버였다 → 모델명으로 사양표 확인 후 대본.
- 같은 주제를 기준 채널이 이미 만들었으면 구도를 바꾼다(4개 추천 → 가격대별 3라운드 대결 6개).
- 카드만 있는 장면은 1초 넘게 멈춘 화면으로 잡힌다 → Root.tsx 가 모든 장면을 천천히 다가가게 하고, 단색 배경 카드(title·vs·summary·cons·cta·price)엔 흐르는 빛을 깐다(지우지 말 것). 130곳 → 14곳 → 0곳.
- 네이버 브랜드커넥트는 Claude in Chrome 에서 막힌 사이트였다 → 쇼핑커넥트 링크는 사용자가 발급해 naver_links.json 에 넣으면 `yt_upload.py OUT --update-meta <영상id>` 로 나중에 추가.

## 하지 말 것
- AI 생성 제품 이미지, 다른 리뷰어 영상·얼굴, 확인 안 된 수치, 가격 단정("최저가 보장").
- 설명란·댓글에 링크 없는 제품 남기기(make_meta.py 가 막는다).
- 비밀값(쿠팡 키·토큰·연결 값)을 채팅·로그·깃허브에 내보내기. `.env*`, `token*.json` 은 저장소에 올리지 않는다(.gitignore).
