# V1.0 쇼핑롱폼-코덱스 스킬

가전·디지털 제품 비교 영상을 한국어로 제작하는 Codex 스킬입니다. 작업 과정과 사용 조건은 [SKILL.md](SKILL.md)에 있습니다.

[Codex 버전 ZIP 다운로드](https://github.com/youtuber04/shopping-longform-skill/archive/refs/heads/codex/v1-shopping-longform.zip) · [썸네일 제작 지침](references/thumbnail_prompt.md) · [모션그래픽 제작법](references/motion.md)

## 제작 기준

- 쿠팡의 최근 판매 자료와 유튜브 주제별 조회 흐름을 살펴보고, 옵션별 판매가가 10만 원 이상인 상품만 선정합니다.
- 한국어와 영어로 CC 영상을 검색하고 재사용 조건과 출처를 확인합니다. Three.js, Remotion, HyperFrames로 기능과 가격 차이를 설명합니다.
- 자막은 문장별로 표시하고 화면을 점점 확대하는 효과는 쓰지 않습니다.
- 썸네일은 아래 예시의 밝은 스튜디오와 파란 가격표, 번개 VS, 남색과 파란색 두 줄 제목을 기준으로 만듭니다.

![가격대별 제품 비교 썸네일 예시](examples/1000063662.jpg)

## 게시와 자동화

연속 제작과 게시를 명시적으로 요청하면 채널과 공개 범위를 확인하고 일부공개 업로드, 제휴 고지와 상품 링크가 포함된 댓글 게시, 브라우저에서 댓글 고정 확인까지 진행합니다. 다른 채널에서 사용하려면 자신의 채널 정보와 제휴 고지 문구를 먼저 설정하세요.

스킬 설치만으로 예약 작업이 생성되지는 않습니다. 연속 제작에는 로컬 Codex 앱에서 설정한 자동화와 실행 중인 PC가 필요합니다. 사용 한도가 풀리면 다음 실행에서 진행 기록과 파일을 확인하고 이어갑니다.

## 설치

이 버전의 브랜치를 Codex 스킬 폴더에 복제하세요. 이미 설치된 폴더가 있으면 로컬 변경을 먼저 확인하세요.

```powershell
git clone --branch codex/v1-shopping-longform --single-branch https://github.com/youtuber04/shopping-longform-skill.git "$HOME/.codex/skills/v1-shopping-longform-codex"
```

새 Codex 대화에서 아래처럼 요청하세요.

> $v1-shopping-longform-codex 로 6인용 밥솥을 비교해 줘. 기존 BGM과 썸네일을 유지하고 가열 방식을 3D로 설명해 줘. 영상은 로컬에 저장해 줘.

Python 3.10 이상, Node.js 22 이상, npm, FFmpeg와 ffprobe가 필요합니다. Remotion 프로젝트는 remotion 폴더에서 npm ci로 준비합니다. HyperFrames 예제는 [설명 그래픽 제작법](references/motion.md)을 따르세요. 외부 TTS 연동 파일, 원본 음원·영상, 제휴 키, 유튜브 인증 정보는 포함하지 않습니다. 업로드할 때는 계정과 공개 범위를 지정하세요.
