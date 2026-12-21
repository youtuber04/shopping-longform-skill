# V1.0 쇼핑롱폼-코덱스 스킬

가전·디지털 제품 비교 영상을 한국어로 제작하는 Codex 스킬입니다. 작업 과정과 사용 조건은 [SKILL.md](SKILL.md)에 있습니다.

## 설치

이 버전의 브랜치를 Codex 스킬 폴더에 복제하세요. 이미 설치된 폴더가 있으면 로컬 변경을 먼저 확인하세요.

```powershell
git clone --branch codex/v1-shopping-longform --single-branch https://github.com/youtuber04/shopping-longform-skill.git "$HOME/.codex/skills/v1-shopping-longform-codex"
```

새 Codex 대화에서 아래처럼 요청하세요.

> $v1-shopping-longform-codex 로 6인용 밥솥을 비교해 줘. 기존 BGM과 썸네일을 유지하고 가열 방식을 3D로 설명해 줘. 영상은 로컬에 저장해 줘.

Python 3.10 이상, Node.js 22 이상, npm, FFmpeg와 ffprobe가 필요합니다. Remotion 프로젝트는 remotion 폴더에서 npm ci로 준비합니다. HyperFrames 예제는 [설명 그래픽 제작법](references/motion.md)을 따르세요. 외부 TTS 연동 파일, 원본 음원·영상, 제휴 키, 유튜브 인증 정보는 포함하지 않습니다. 업로드할 때는 계정과 공개 범위를 지정하세요.
