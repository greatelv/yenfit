---
name: yenfit-seo-growth
description: >-
  Use this skill when writing SEO comparison guides, enriching shopping item editorial pages, drafting 1-time Naver feeder blog posts or community seeding copy (Naver Cafe / Threads), managing affiliate links in src/data/affiliates.json, or optimizing conversion rate and cookie attribution.
---

# YenFit SEO, Content & Affiliate Growth Playbook

2026년 검색 환경(구글 AI Overview 제로클릭 · Scaled Content Abuse 필터 · 네이버 외부 사이트 제약)과 한국 여행 제휴 누수(모바일 앱 이탈 · 1일 쿠키 · 네이버 호텔 덮어쓰기)를 돌파하는 실행 가이드입니다.

## 1. SEO 콘텐츠 작성 원칙 (AIO & 스팸 방어)
- **얇은 페이지 금지:** 모든 가이드(`/pass/*`, `/stay/*`, `/tax-free-2026`)와 쇼핑 품목 상세(`/shopping/[slug]`)는 단순 가격 나열을 금지하고, **구체적 손익 판정 기준 + 2026 최신 변경점 + 실수 방지 팁 + FAQ(`FAQPage` JSON-LD)**를 최소 800자 이상으로 구성합니다.
- **인터랙티브 도구 직결:** AI 요약만으로 끝낼 수 없는 개인 일정 계산기 CTA를 글 최상단 결론 요약 바로 아래에 배치합니다.
- **점진적 확장:** 쇼핑 품목은 GSC 색인율과 CTR을 확인하면서 단계적으로 확장합니다.

## 2. 1회성 네이버 피더 블로그 & 커뮤니티 시딩 포맷
- 유지보수 노동을 없애기 위해 매일 연재하지 않고 **에버그린 핵심 키워드 15편**만 1회성으로 제작(`content/naver-feeder/`)합니다.
- **권장 글 구조:**
  1. 2026 변경점 훅(예: 주유패스 3,500엔 인상 / 2026.11 면세 사후환급제)
  2. 핵심 비교표 1개 (스크린샷·카드화 가능)
  3. "내 일정으로 30초 만에 계산해 보기" → 엔핏 해당 계산기 URL 연결
  4. 하단 자연스러운 요약 및 FAQ
- **커뮤니티 시딩(네일동·스레드):** 광고 톤을 절대 배제하고 *"직접 쓰려고 만든 무료 계산기 공유 (피드백 반영 예정)"* 포맷으로 실사용 결과 캡처와 함께 작성합니다.

## 3. 제휴 링크 & 쿠키 최적화 규칙 (`src/data/affiliates.json`)
- **숙소:** 1차 메인 CTA = **Trip.com** (5.5%, 웹 30일/앱 7일 쿠키) · 병렬 비교 = **Agoda** (6%, 1일 쿠키) — 반드시 일정·인원 프리필 딥링크 유지.
- **교통·티켓·통신:** **Klook** (최대 5%, 30일 쿠키) + **Airalo eSIM** (12%, 30일 쿠키, 익월 8일 빠른 확정).
- **쿠팡 파트너스:** 정적 숫자를 절대 "쿠팡가"로 표기 금지(`국내 시중 참고가` 분리 + `쿠팡 실시간 가격 확인` 버튼), 누적 판매액 15만 원 최종 승인 전까지 수동 딥링크 유지.
- **쿠키 리프레시 카피:** 계산 결과·예산표에서 *"카카오톡 나에게 보내기로 저장 후 결제 시 다시 열기"* 안내를 유지해 실제 결제 순간 쿠키를 갱신합니다.

## 4. 컴플라이언스 검증
- 모든 제휴 노출 페이지 **최상단**에 공정위·쿠팡 대가성 문구(`DisclosureBar`) 존재 확인.
- 계산기 결과·호텔 매칭·예산표 전환 영역에 AdSense 배치 금지(`ManualEditorialAdSlot`은 하단 정보 가이드 전용).
- `src/data/affiliates.json` 또는 `src/data/guides.json` 수정 후 반드시 `npm run validate:data` 실행.
