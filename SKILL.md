---
name: v1-shopping-longform-codex
description: 한국어 가전·디지털 쇼핑 롱폼을 신규 제작하거나 기존 편을 리메이크한다. 쇼핑롱폼, TOP5, 브랜드 VS, 단일 제품 리뷰에서 제품 선정, 대본, 내레이션, Three.js 기능 설명, HyperFrames, Remotion 렌더와 썸네일 제작을 수행한다. 요청 시 유튜브 업로드까지 진행한다.
---

# V1.0 쇼핑롱폼-코덱스 스킬

보고와 화면 문구는 한국어로 쓴다. Codex가 도입부부터 본편까지 로컬 코드로 만든다. Google Flow, Muse, Gemini 웹 제작, 다른 코딩 에이전트 호출을 사용하지 않는다. 사용자가 유지하라고 한 기존 파일은 그대로 가져온다. 새 썸네일도 Codex에서 직접 제작한다.

## 작업 준비

- 설치 폴더를 작업 폴더로 복사해 실행한다. 원본의 props.json과 사용자 설정 파일을 덮어쓰지 않는다. 아래 OUT은 프로젝트 안의 새 편집 폴더다. 명령은 스킬 사본에서 실행하고 OUT을 실제 절대 경로로 바꾼다. 공백이 있는 경로는 따옴표로 감싼다.
- Python 3.10+, FFmpeg, ffprobe, Node.js 22+, npm을 확인한다. remotion에서 npm ci로 잠금 파일의 버전을 설치한다. 제휴 키와 SHOPLONG_CHANNEL은 환경변수나 ~/.codex/shoplong.env에 둔다. 이 PC의 이전 설정 경로는 호환용으로 읽을 수 있다. 비밀 파일과 편집 원본을 Git 또는 렌더용 public 폴더에 넣지 않는다.
- 리메이크는 이전 products.json, specs.json, scenes.json, youtube_upload.json과 미디어를 확인한다. 요청한 BGM 파일과 bgmVolume, 도입 영상, 자막, 썸네일을 고정하고 새 폴더에서 시작한다. 새 대본에 예전 내레이션이 섞이지 않게 한다. 지난 영상 ID나 업로드 기록을 새 OUT으로 복사하지 않는다.
- 참고 영상이 있으면 자막과 화면을 함께 확인해 도입, 기준 제시, 제품별 설명, 결론의 시간을 기록한다. 화면을 보지 못했다면 시각 분석 범위를 명시한다. 문장과 그래픽은 새로 만든다. 참고 자료와 사용자 지시가 다르면 사용자 지시를 따른다.

## 제품 선택과 검증

- 새 편은 가전·디지털 10만 원 이상으로 정한다. 카테고리가 없으면 계절성과 실제 수요를 확인해 고른다. 가격대별 TOP5, 브랜드·방식 비교 또는 단일 리뷰를 선택한다. 기존 편의 제품을 유지하라는 요청이 있으면 모델과 옵션을 먼저 대조한다.
- 신규 소싱은 `python scripts/find_products.py OUT "전기밥솥" --queries "쿠쿠 IH 압력밥솥" "쿠첸 IH 압력밥솥"`처럼 검색어를 최대 5개로 한정한다. 품절, 해외 구매, 중복 상품을 제외한다. TOP5는 가격순, VS는 같은 조건끼리 묶고 제품 번호를 끝까지 유지한다.
- candidates.json과 공식 사양, 판매 페이지를 대조해 OUT/products.json 배열을 만든다. name, short, model, price, price_text, coupang, coupang_url, image, for_who를 기록한다. image는 OUT 기준 상대 경로다. 가격 조사일, 옵션, 수치 출처, 확인한 단점과 불확실한 부분을 별도 specs.json에 보관한다. 가격이 달라진 경우 비교 기준일을 표시한다.
- `python scripts/make_links.py OUT`으로 쿠팡 파트너스 링크를 확인한다. 네이버 쇼핑커넥트에서는 상품명으로 먼저 검색한다. 결과가 부족하면 브랜드와 시리즈명, 용량 순으로 검색어를 넓힌다. 검색 결과의 모델 번호와 용량, 구성품까지 대조한다. 다른 모델은 참고용 상세 주소로만 구분하고 영상에 연결하지 않는다. 발급 요청이 있으면 일치하는 상품에서 링크 발급을 선택하고 발급 결과를 확인한다. 로그인은 사용자가 직접 한다. ~/.codex/naver_links.json의 동일 모델 링크를 재사용할 수 있다. 제품별로 쿠팡 다음 줄에 네이버 링크를 둔다. 형식은 examples/naver_links_example.json을 본다. 링크가 없으면 임의로 만들지 않는다.

## 대본과 장면

- 새 기획은 references/reference_analysis.md에서 필요한 구성만 참고한다. 16:9, 1920×1080, 30fps로 단일 3~6분, VS 6~12분, TOP5 9~15분, 전체 라인업 최대 40분을 기준으로 조절한다.
- 첫 15~20초에 구체적인 구매 고민을 던진다. 세 가지 기준을 보여 준 뒤 제품별로 사용 상황, 가격 차이, 기능 원리, 단점과 해결책, 맞는 사람을 설명한다. 마지막에는 첫 질문에 답하고 상황별 표를 보여 준다. 비교 구간은 ‘첫 번째 비교’처럼 쓴다. 과장된 최저가, 확인하지 않은 순위·후기, 없는 쿠폰이나 고정 댓글 안내는 넣지 않는다.
- examples/scenes_example.json과 remotion/src/types.ts에 맞춰 OUT/scenes.json을 작성한다. 각 장면에 고유 id, caption, 읽기용 tts, layout을 둔다. 첫 장면과 각 구간 시작에만 chapter를 붙인다. 숫자와 영문은 자연스럽게 읽히도록 tts를 한글로 풀고 caption은 사양 표기를 보존한다.
- [모션그래픽 제작법](references/motion.md)에 따라 Three.js 분해·단면·작동 장면, HyperFrames의 수치·스위치·비교 설명과 제품 실사를 섞는다. 새 후킹은 제품 사진과 3D 회전, 가격 차이, 질문을 코드로 연출한다. 실사는 사용 가능한 자료에서 고른다. 도해는 실제 제품과 구분해 표시한다. 같은 화면을 세 장면 연속 쓰지 않는다. 요약표는 active로 한 행씩 강조한다.
- Codex 코드로 만드는 장면은 실물 촬영처럼 보이도록 제작한다. 실제 제품의 여러 각도 사진과 치수를 기준으로 비율과 부품을 맞춘다. Three.js에서 금속·플라스틱·유리의 거칠기와 반사, 스튜디오 조명, 접지 그림자, 경첩과 부품의 실제 동작을 구현한다. 기능 설명용 단면과 강조색은 필요한 범위에만 사용하고 3D 예시임을 표시한다. 렌더 후 실물과 비교해 재질·조명과 부품 간섭을 확인한다.
- 전체 영상에 점진적인 확대·축소, 자동 패닝, 켄 번스 효과를 넣지 않는다. 장면 전체, 중첩된 사진과 영상, 제목, 가격, 표, HyperFrames 그래픽의 배율은 처음부터 끝까지 고정한다. 원본 영상 재생, 제품 구조의 3D 동작, 막대·스위치·자막 애니메이션은 유지한다.
- 밥솥 편 01:59와 02:16처럼 영상과 기능 목록이 나란히 있는 features와 checklist는 양쪽 영역 모두 위치와 크기를 고정한다. 항목은 투명도만 바꿔 차례로 표시한다. VS 카드도 고정하고 제목과 표는 하단 자막 영역을 비운다. 렌더 후 같은 장면의 초반과 끝에서 카드 폭과 영상 가장자리를 대조한다.
- 구매자 경험을 요약하는 화면의 제목은 항상 **일부 구매후기**로 쓴다. 구매후기는 붙여 쓰고 대괄호나 강조 기호를 제목에 넣지 않는다. 제품 사양 자체의 제약과 개별 구매자의 경험을 구분한다.
- 자막은 remotion/src/parts.tsx의 Pretendard Bold 58, 하단 흰 알약, 남색에서 파랑으로 채우는 방식을 유지한다. 한 번에 한 문장만 표시한다. 장면 안에 두 문장이 있으면 길이에 관계없이 먼저 종결 부호나 줄바꿈에서 나눈다. 한 문장이 화면 폭을 넘을 때만 그 문장 안에서 어절 단위로 나눈다. 앞 문장의 끝을 다음 문장에 붙이지 않는다. 예를 들어 ‘조사한 가격은 13만 4천 원 정도였어요.’를 온전히 보여 준 뒤 ‘이 가격에 압력 취사가 됩니다.’로 전환한다. 내레이션의 문장 사이 쉼과 자막 전환 시점을 확인한다.
- 썸네일은 [썸네일 지침](references/thumbnail_prompt.md)을 따른다. BGM은 승인된 음원을 우선하고 새로 필요하면 numpy와 scipy를 설치한 뒤 `python scripts/make_bgm.py OUT/audio --sec 180 --only 1`로 코드 합성한다. bgm에는 실제 상대 경로를 쓰고 배경음은 0.03부터 조절한다.

## 음성, 렌더, 검수

1. SHOPLONG_TTS_DIR은 scripts/site_tts.py와 연결 설정이 있는 폴더다. 기존 Kore 음성은 `python scripts/tts_scenes.py OUT --voice Kore --workers 4`로 합성한다. 대본 수정 시 --redo 또는 변경한 장면의 새 음성을 사용한다. 연동이 없으면 제공된 녹음 또는 사용 가능한 한국어 음성을 연결하고 실제 길이를 재서 audio와 dur를 채운다.
2. `python scripts/fix_sources.py OUT` 실행 전 장면 파일을 백업한다. 변경 구간과 속도를 검수한다. start는 원본 초, rate는 재생 배속이다. 같은 도입부를 분할한 경우 누적 프레임에 배속을 곱해 다음 시작점을 정한다.
3. `python scripts/render.py OUT --still 45,150`으로 장면별 대표 프레임 번호를 바꿔 검사한다. `python scripts/render.py OUT`으로 final.mp4를 만든다. 3D 검은 화면, 멈춤, 잘린 문구, 번호, 음량과 동기를 확인한다. `python scripts/verify.py OUT`으로 장면과 실제 영상 길이, 해상도, 음성, 썸네일을 대조한다.
4. OUT/meta_input.json에 title, category, top_label, hook, summary, hashtags, tags, comment_ask를 작성하고 `python scripts/make_meta.py OUT`을 실행한다. OUT/upload에서 제휴 고지, 시간표, 링크, 제품 순서를 검수한다.

## 유튜브

명시적인 업로드 요청이 있을 때만 실행한다. google-api-python-client, google-auth-oauthlib를 설치한다. PANGPD_YT_DIR 또는 ~/.codex/youtube_oauth에 client_secret.json을 둔다. 최초 연결은 `python scripts/yt_upload.py --auth --channel "채널명"`으로 한다.

`python scripts/yt_upload.py OUT --channel "채널명" --channel-id "채널ID" --privacy unlisted`

일부공개는 unlisted다. 사실적으로 합성한 장면이 있으면 --synthetic을 쓴다. 댓글은 요청받았을 때만 --comment를 추가한다. 기존 영상 수정은 별도 요청이 있을 때만 진행한다. 응답을 OUT/youtube_upload.json에 기록한다. 실패 시 영상 ID 발급 여부부터 확인하고 중복 업로드를 피한다. API로 채널, 공개 범위, 처리 결과, 썸네일 적용을 확인한 뒤 영상 링크를 전달한다.
