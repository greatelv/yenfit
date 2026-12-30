# 엔핏 (YenFit) — 일본 여행·쇼핑 손익 계산 플랫폼

엔저·원고 시대(및 환율 반전 시에도 유효한) 일본 여행 교통패스 본전 계산기, 동선 기반 숙소 권역 매칭기, **2026.11 신(新) 일본 사후환급제** 한·일 쇼핑 가격비교, 총예산 카톡 공유를 제공하는 무로그인·무DB Next.js 웹앱입니다.

## 핵심 구조 (Vercel + GitHub 네이티브)
- **프레임워크:** Next.js 16 App Router (150+ 정적 SSG 페이지 + 2개 경량 Vercel Functions)
- **호스팅 & CI/CD:** GitHub 저장소 연동 **Vercel** 자동 배포 (`main` 푸시 → 프로덕션 자동 배포, PR → 프리뷰 URL 자동 생성)
- **Vercel Functions (무료/경량):**
  - `src/app/api/fx/route.ts`: Frankfurter API v2 실시간 환율 + 12시간 Vercel CDN 캐싱(`s-maxage=43200`) + `@vercel/functions` 커스텀 메트릭(`fx.fetch`, `fx.duration_ms`)
  - `src/app/budget/page.tsx` (`generateMetadata`): `/budget/?s=...` 카카오톡·네이버 동적 OG 메타 태그 서버 생성 (LZ 압축 폭탄 및 피싱 문자열 차단 내장)
- **보안 & 캐시 헤더:** `next.config.ts`의 `async headers()`로 일원화
- **데이터 & 검증:** `src/data/*.json` + `scripts/validate-data.ts` (빌드 시 Zod & 약관 문구 자동 검증)
- **GitHub Actions 자동화:**
  - `.github/workflows/ci.yml`: 푸시/PR마다 Lint · Typecheck · Vitest · Build 자동 게이트
  - `.github/workflows/weekly-link-check.yml`: 매주 일요일 제휴 URL·스키마 자동 헬스체크

## 로컬 개발 & 검증
```bash
npm install
npm run validate:data   # JSON 마스터 데이터 Zod & 세율·약관 무결성 검증
npm test                # 계산 엔진 & 동적 OG 단위 테스트
npm run lint            # ESLint 0 error / 0 warning 검사
npm run typecheck       # TypeScript strict 타입 검증
npm run build           # 데이터 검증 + Next.js 프로덕션 빌드
npm run dev             # 로컬 개발 서버 실행
```

## Vercel + GitHub 배포 안내
1. GitHub 저장소(`main`)에 푸시하면 연결된 Vercel 프로젝트가 자동으로 프로덕션 빌드를 배포합니다.
2. **환경 변수(선택):**
   - `NEXT_PUBLIC_SITE_URL`: 커스텀 도메인(`https://yenfit.kr`) 연결 전에는 Vercel의 `VERCEL_PROJECT_PRODUCTION_URL`을 자동 사용합니다.
   - `NEXT_PUBLIC_ADSENSE_CLIENT`: 애드센스 승인 완료 후 에디토리얼 하단 슬롯을 활성화할 때 설정합니다.
3. **Vercel 요금제 참고:** 프로토타입·초기 검증은 Hobby 플랜으로 즉시 운영 가능하며, AdSense·제휴 마케팅 등 본격적인 상업적 수익화 시점에는 Vercel 약관 준수를 위해 **Vercel Pro** 업그레이드를 권장합니다.
4. 발급받은 제휴 링크를 `src/data/affiliates.json` 한 곳에만 교체 후 `git push`하면 전체 사이트에 일괄 반영됩니다.
