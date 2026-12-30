import type { Metadata } from "next";
import { SITE_URL } from "@/lib/data";

export const metadata: Metadata = {
  title: "데이터 검증 기준 및 중립성 선언",
  description:
    "엔핏(YenFit)의 일본 교통 요금, 2026.11 신 면세 사후환급제, 한·일 쇼핑 가격비교 데이터 검증 원칙과 중립적 추천 철학을 안내합니다.",
  alternates: { canonical: `${SITE_URL}/about/` },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-sm leading-relaxed text-slate-700">
        <h1 className="text-2xl font-black text-slate-900">
          엔핏(YenFit) 데이터 검증 기준 및 중립성 선언
        </h1>
        <p>
          엔핏(YenFit)은 엔저·엔고 등 환율 환경과 무관하게 한국인 여행객이 일본
          여행 및 현지 쇼핑에서 불필요한 지출을 줄일 수 있도록 설계된 무료
          계산기 플랫폼입니다.
        </p>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            1. 중립적 손익 판정 원칙
          </h2>
          <p className="mt-1.5">
            패스를 판매해 수수료를 얻을 수 있더라도, 이용자의 실제 일차별
            일정에서 패스 구매가 ICOCA 단품보다 비싸다면 명확하게{" "}
            <strong>&ldquo;패스 사면 손해&rdquo;</strong>라고 판정합니다. 쇼핑
            비교 역시 부피·무게 대비 일본 구매 이득이 적으면 국내 구매를
            권장합니다.
          </p>
        </section>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            2. 데이터 검증 및 갱신 주기
          </h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>
              <strong>환율:</strong> Frankfurter(ECB) 공개 기준 환율을 12시간
              엣지 캐시로 자동 갱신하며, 사용자가 트래블월렛/카드 환율을 직접
              입력할 수 있습니다.
            </li>
            <li>
              <strong>철도·패스 요금:</strong> JR 서일본·난카이·오사카메트로,
              JR 동일본·도쿄메트로·게이세이·오다큐, JR 규슈·니시테쓰·후쿠오카
              시영지하철 공식 공시 요금을 분기별로 검증합니다.
            </li>
            <li>
              <strong>세법·관세:</strong> 2026년 11월 1일 시행 일본 신
              사후환급제(8%/10% 세율, 세전 5,000엔, 공항 반출 확인)와 대한민국
              관세청 여행자 휴대품 면세 기준(800달러, 주류 2L·400달러, 향수
              100mL)을 반영합니다.
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
