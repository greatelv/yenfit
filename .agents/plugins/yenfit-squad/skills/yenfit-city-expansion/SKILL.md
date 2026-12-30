---
name: yenfit-city-expansion
description: >-
  Use this skill when expanding YenFit to a new Japanese destination (such as Tokyo, Fukuoka/Kyushu, Sapporo, Takamatsu, or Matsuyama), adding a new city transit pass calculator, stay zone matcher, or city-specific comparison guides.
---

# YenFit New City Expansion Runbook

오사카 MVP와 동일한 0원 정적 엔진에 신규 일본 도시(도쿄·후쿠오카/규슈·삿포로 등)를 안전하게 확장하는 표준 절차입니다.

## 실행 순서 (PM 오케스트레이션)

1. **데이터 리서치 위임 (`yenfit-data-curator` 서브에이전트 호출):**
   - 공식 철도사 최신 요금과 제외 노선(JR/사철/메트로/특급권)을 웹 검색으로 검증합니다.
   - `src/data/<city>-transit.json`: 핵심 거점 12~15개, 구간 운임 매트릭스, 2026 최신 패스 DB, 1클릭 인기 프리셋 4종, 유료 관광지 작성.
   - `src/data/<city>-stay.json`: 4대 숙소 권역 프로필 + 권역당 검증 호텔 4곳(가성비·평점 베스트·대욕장·가족룸).
   - `src/data/affiliates.json`: 해당 도시의 Trip.com(30일 쿠키 메인)·Agoda(1일 쿠키 병렬)·Klook 티켓/패스 엔트리 추가.
2. **엔진·라우트 확장 (`yenfit-frontend-eng` 서브에이전트 호출 또는 메인 직접 수행):**
   - `src/lib/schemas.ts`와 `scripts/validate-data.ts`에 신규 도시 JSON 검증 등록.
   - `src/lib/pass-engine.ts`·`stay-engine.ts`를 `cityId` 파라미터 기반으로 일반화하고, 신규 도시 핵심 시나리오 단위 테스트 3개 이상 추가(`src/lib/__tests__/`).
   - `/pass/<city>/`, `/pass/<city>/[slug]/`, `/stay/<city>/`, `/stay/<city>/[slug]/` 정적 페이지(`generateStaticParams`)와 `src/app/sitemap.ts` 연결.
   - 헤더·홈·총예산 리포트의 도시 스위처 연결.
3. **심층 SEO 가이드 보강 (`yenfit-seo-growth` 스킬 적용):**
   - `src/data/guides.json`에 해당 도시 고의도 비교 가이드 최소 6편(교통 2~4 + 숙소 권역 4) 작성.
4. **최종 게이트 감사 (`yenfit-qa-auditor` 서브에이전트 호출):**
   - `npm run lint && npm run typecheck && npm test && npm run build` 0 error / 0 warning 및 신규 도시 패스 커버리지 엣지 케이스 감사.

## 완료 기준 (DoD)
- 신규 도시가 100% 정적 export(`out/`)로 생성되고 `sitemap.xml`에 포함됨.
- 손해 패스 시나리오에서 단호하게 "ICOCA/단품 승리"가 판정되는 단위 테스트 통과.
- 모든 제휴 페이지 최상단에 `DisclosureBar`가 배치되고 전환 영역에 AdSense가 없음.
