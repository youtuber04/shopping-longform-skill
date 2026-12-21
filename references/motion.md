# 기능 설명 그래픽

참고 영상 https://www.youtube.com/watch?v=CkhpmKsD5cU 의 탐색 미리보기와 자막을 대조했다. 도입부에는 제품이 늘어서고 0분 40초경부터 가열 단면, 압력 전환, 내솥 비교가 이어진다. 제품별로 실사와 숫자 강조, 좌우 카드가 교차하고 10분 32초경부터 용도별 결론과 관리법으로 넘어간다. 이 리듬을 새 자료에 적용한다.

1. 한 장면에 한 질문을 둔다. 예를 들어 ‘IH면 무압도 될까?’를 띄우고 가열 방식과 압력 선택을 한 행씩 따로 등장시킨다.
2. Three.js 설명은 remotion/src/layouts/Model3D.tsx를 사용한다. 밥솥 외 제품은 해당 구조에 맞게 메시를 새로 작성한다. 열판과 IH에는 heat, 분리 부품에는 explode와 cover, 압력 전환에는 pressure, 수치 비교에는 gauge, 회전에는 spin을 쓴다. 가열과 압력, 재질과 표면 처리를 혼동하지 않는다. 개념도임을 표시한다.
3. HyperFrames는 examples/hyperframes/index.html을 새로운 작업 폴더 hf에 복사하고 편집한다. 프로젝트 상위에서 npm install hyperframes gsap을 실행하고 node_modules/gsap/dist/gsap.min.js를 hf/assets에, remotion/src/fonts/Pretendard-Bold.otf를 hf/assets/fonts에 복사한다. 각 섹션의 시작점, 길이, 전체 길이, GSAP 타임라인과 문구를 같이 수정한다. 예시의 제품과 금액은 기존 밥솥 편 기준이다.

```sh
npx hyperframes check hf --json
npx hyperframes render hf -o guide.mp4 --fps 30 --workers 3
ffmpeg -ss 5 -i guide.mp4 -t 5 -an -c:v libx264 -crf 15 OUT/media/part2.mp4
```

4. 필요한 섹션마다 별도 파일로 잘라 footage로 넣는다. 전체 화면과 중첩 미디어에 줌을 넣지 않는다. 장면 시작과 끝의 카드 폭을 대조한다. start는 0, rate는 (클립 초 − 0.07) ÷ 장면 초로 설정한다. 차이가 크면 타임라인부터 다시 맞춘다. 한 화면에서 비교하는 값은 같은 기준을 쓴다. 예시처럼 추가 비용을 횟수로 나눌 때는 가정, 단위, 분모, 반올림 기준을 함께 적는다.
5. 대표 화면과 장면 경계 양쪽을 확인한다. 3D는 검은 화면과 자막 겹침, 표는 마지막 행, 실사는 제품과 음성 일치를 본다. 배지는 왼쪽 위, 자막은 기존 하단 흰 알약을 유지한다.

## 구매 가이드 화면

- spotlight는 왼쪽에 실제 제품 사진, 오른쪽에 모델과 가격, 특징 세 가지를 보여 준다.
- meter는 두 수치를 비교한다. 각 items 항목의 tag에는 큰 값을 1로 놓은 비율을 문자열로 입력하고 sub에는 단위를 포함한 실제 수치를 입력한다. 가격 비교에는 조사 기준일을 함께 표시한다.
- lineup은 images와 items를 같은 순서로 최대 여섯 개 배치한다. text에는 제품명, sub에는 특징, price에는 가격을 넣는다. active로 설명 중인 제품을 표시한다.
- switches는 kicker와 세 항목으로 기능의 차이를 설명한다. 지원 여부는 모델별 근거를 확인한다.
- 모든 화면의 배율을 고정한다. 구매후기 제목은 일부 구매후기로 통일하고 강조용 괄호를 화면에 남기지 않는다.
