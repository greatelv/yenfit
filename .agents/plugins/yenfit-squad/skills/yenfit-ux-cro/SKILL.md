---
name: yenfit-ux-cro
description: >-
  Use this skill when designing, polishing, or auditing YenFit UI components, mobile/tablet responsiveness, KakaoTalk/Naver In-App Browser UX, design tokens in globals.css, conversion layout (CRO), or accessibility.
---

# YenFit Mobile-First Fintech UX & CRO Checklist

한국인 여행객의 80%+가 접속하는 **모바일 및 카카오·네이버 인앱브라우저**와 일본 현지 한 손 조작 환경에서 전환율과 신뢰감을 극대화하는 디자인·UX 점검 기준입니다.

## 1. 시각 디자인 토큰 (`src/app/globals.css`)
- **컬러 위계:** 캔버스 `#F8FAFC`, 카드 `#FFFFFF`, 주 강조 코발트 `#1D4ED8`, 절약·이득 에메랄드 `#059669`, 손해·관세 경고 로즈 `#E11D48`, 주의·신제도 앰버 `#D97706`.
- **금융급 숫자 타이포그래피:** 모든 금액(¥, 원, $), 환율, 절약률, 관세 게이지는 반드시 `tabular-nums`를 적용하고 원화와 엔화의 시각 위계를 명확히 구분합니다.
- **경량 에셋(Core Web Vitals 최적화):** 외부 무거운 이미지·차트 라이브러리 대신 Tailwind CSS + Lucide SVG + 시맨틱 HTML을 사용해 모바일 LCP 1.5초 이하를 유지합니다.

## 2. 핵심 UX·전환율(CRO) 점검표
1. **30초 첫 결과 도달:** 계산기 첫 화면에서 1클릭 프리셋만으로 즉시 손익 판정 결과를 볼 수 있는지 확인.
2. **명확한 손익 헤드라인:** *"주유패스 사면 ○○원 손해!"* / *"○○원 이득!"*처럼 결론을 숫자로 첫 줄에 배치.
3. **인라인 현장 수정:** 쇼핑 비교 카드에서 매장 가격표를 한 번 탭해 즉시 재계산 가능한지 확인.
4. **전환 영역 무광고:** 계산기 판정 카드·호텔 추천 카드·예산 리포트 주변에 AdSense나 시각 방해 요소가 없는지 확인.
5. **전 구간 반응형 브레이크포인트 검증:**
   - `375px` 모바일: 하단 고정 탭바와 푸터 겹침 없음(`pb-24`), 터치 타깃 최소 40px.
   - `817px ~ 1024px` 태블릿/분할화면: 상단 헤더 내비게이션과 환율 알약(`100엔 = 915원`)에 `whitespace-nowrap shrink-0` 적용으로 단어 중간 줄바꿈 차단.
   - `1440px` 데스크톱: `max-w-5xl`/`max-w-6xl` 중앙 정렬 및 표 가로 스크롤(`overflow-x-auto`) 안전 처리.
6. **카카오·네이버 인앱브라우저 대응:** 공유 URL(`/budget/?s=...`)이 `localStorage` 없이 렌더링되고, 인앱브라우저 감지 시 외부 브라우저 열기 안내 배너가 깔끔하게 표시되는지 확인.

## 3. 수정 후 필수 확인
- `npm run lint && npm run build` 통과 및 가능 시 로컬 프리뷰 브라우저로 모바일·태블릿·데스크톱 3개 폭 시각 확인.
