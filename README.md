# V1.0 쇼핑롱폼 — 제품 TOP5 비교 롱폼 완전 자동화 (Claude Code 스킬)

카테고리 하나(예: 건조기)만 주면 Claude Code 가
**후보 상품 조사 → TOP5 선정 → 대본 → 내레이션 → 모션그래픽 영상(16:9, 10~13분) → 제목·설명란·고정댓글(쿠팡 파트너스·네이버 쇼핑커넥트 링크) → 유튜브 업로드·댓글**
까지 자동으로 합니다.

기준 영상 구성·화면 스타일 분석: [`references/reference_analysis.md`](references/reference_analysis.md)

## 설치
1. 이 폴더를 `~/.claude/skills/V1.0 쇼핑롱폼` 에 둡니다.
2. `.env.example` 을 `.env.local` 로 복사하고 쿠팡 파트너스 키를 넣습니다.
3. `cd remotion && npm install`
4. `pip install google-api-python-client google-auth-oauthlib` · ffmpeg · yt-dlp 설치
5. 유튜브 연결(한 번): `~/.claude/youtube_oauth/client_secret.json`(구글 클라우드 OAuth 데스크톱 클라이언트, YouTube Data API v3 사용 설정) 준비 후
   `python scripts/yt_upload.py --auth --channel <내 채널 이름>`
6. (선택) 네이버 쇼핑커넥트 링크를 `naver_links.json` 에 모아 둡니다(`examples/naver_links_example.json`).

## 사용
Claude Code 에서 `/V1.0 쇼핑롱폼 건조기` 또는 "건조기로 쇼핑롱폼 만들어 줘".

## 링크 자동화
| 링크 | 방식 |
|---|---|
| 쿠팡 파트너스 | 공식 Open API(상품 검색 + 딥링크)로 완전 자동 |
| 네이버 쇼핑커넥트 | 링크 발급 API 가 공개되어 있지 않음 → 미리 발급한 링크 목록에서 제품명·모델명으로 자동 매칭(없으면 브라우저로 [링크 발급] 버튼) |
| 고정댓글 | 유튜브 API 로 댓글 작성은 자동, '고정'은 API 가 없어 브라우저로 처리 |

## 폴더
- `SKILL.md` — Claude 가 따르는 전체 절차
- `scripts/` — 쿠팡 API, 링크, 설명란·댓글, TTS, 렌더, 업로드
- `remotion/` — 화면 틀 10종(실사·무대 제품·큰 제목·기능 카드·좌우 비교·가격 배지·아쉬운 점·번호 목록·한 줄 정리·링크 안내)
- `examples/` — scenes.json 예시

비밀값(키·토큰)은 `.gitignore` 로 저장소에 올라가지 않습니다.
