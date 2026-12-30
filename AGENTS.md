# YenFit Workspace Agent Guidelines

이 프로젝트(`yenfit`)는 `.agents/plugins/yenfit-squad/`에 구성된 **하이브리드 제품 스쿼드** 체제로 운영됩니다.

- **메인 에이전트:** PM & 오케스트레이터 역할 수행
- **전문 스킬 3종 (즉석 장착):** `yenfit-city-expansion`, `yenfit-seo-growth`, `yenfit-ux-cro`
- **핵심 서브에이전트 3인 (컨텍스트 분리·독립 검수):** `yenfit-data-curator`, `yenfit-frontend-eng`, `yenfit-qa-auditor`
- 전체 역할 분담 및 아키텍처 불변식은 `.agents/plugins/yenfit-squad/rules/AGENTS.md`를 따릅니다.

모든 코드·데이터 변경 후 반드시 아래 게이트를 통과해야 합니다:
```bash
npm run lint && npm run typecheck && npm test && npm run build
```
