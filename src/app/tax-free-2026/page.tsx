import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { SHOPPING_CATALOG, SITE_URL } from "@/lib/data";
import { TaxFreeQuickCalculator } from "@/components/TaxFreeQuickCalculator";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

export const metadata: Metadata = {
  title: "2026년 11월 일본 신(新) 면세 사후환급제 계산기 & 공항 반출 절차 총정리",
  description:
    "2026년 11월 1일부터 전면 시행된 일본 선결제·공항 사후환급제(Refund Method)! 소비세 8%(식품) vs 10%(일반·주류) 예상 실환급액 계산과 위탁수하물 전 공항 키오스크 4단계 절차를 확인하세요.",
  alternates: { canonical: `${SITE_URL}/tax-free-2026/` },
};

const TAX_FREE_FAQ = [
  {
    q: "2026년 11월 이후 일본 매장에서 여권을 보여주면 바로 면세 할인이 되나요?",
    a: "아니요. 시내 일반 면세점(돈키호테·드럭스토어·백화점 등)에서는 소비세(8% 또는 10%)가 포함된 전액을 먼저 결제하고, 출국 공항 세관에서 반출 확인을 받은 뒤 카드·모바일 등으로 사후 환급받는 방식으로 전면 개편되었습니다. 단, 공항 국제선 출국장 내부의 Duty-Free 매장은 기존처럼 즉시 면세가로 구매합니다.",
  },
  {
    q: "밀봉 봉투와 소모품 50만 엔 한도는 정말 없어졌나요?",
    a: "네, 2026년 11월 개편과 함께 일반물품·소모품 구분, 특수 밀봉 포장, 소모품 1인 50만 엔 상한이 모두 폐지되었습니다. 단, 면세 환급 대상 물품을 일본 체류 중 개봉해 소비하거나 영수증 내 품목이 하나라도 누락되면 해당 영수증 전체의 환급이 취소됩니다.",
  },
  {
    q: "공항에서 캐리어를 먼저 부치고 세관 키오스크에 가면 어떻게 되나요?",
    a: "빨간불(실물 검사 대상)에 걸렸을 때 물품을 제시할 수 없어 환급이 거절됩니다. 반드시 '위탁수하물 부치기 전'에 공항 세관 키오스크에서 여권 스캔과 반출 확인을 마친 뒤 체크인 카운터로 가셔야 합니다.",
  },
];

export default function TaxFree2026Page() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: TAX_FREE_FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <BreadcrumbJsonLd
        items={[
          { name: "홈", path: "/" },
          { name: "2026 일본 신 사후환급제 가이드", path: "/tax-free-2026/" },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <header className="mt-5">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
          2026.11.01 전면 시행 · 필수 필독
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          2026 일본 신(新) 면세 사후환급제 계산기 & 공항 절차 가이드
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          기존 블로그의 &ldquo;매장 즉시 면세·밀봉봉투&rdquo; 정보는 2026년 11월
          부로 폐지되었습니다. 달라진 환급률(8%/10%), 수수료, 공항 키오스크
          동선을 한 번에 정리했습니다.
        </p>
      </header>

      <div className="mt-6">
        <TaxFreeQuickCalculator />
      </div>

      {/* Old vs New Comparison Table */}
      <article className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-black text-slate-900">
          구(舊) 즉시 면세 vs 2026.11 신(新) 사후환급제 비교
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="p-3 font-extrabold text-slate-700">구분</th>
                <th className="p-3 font-extrabold text-slate-500">
                  기존 (2026.10 이전)
                </th>
                <th className="p-3 font-extrabold text-blue-800">
                  현재 (2026.11.01 이후)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="p-3 font-bold">결제 방식</td>
                <td className="p-3">매장에서 세금 제외 즉시 할인</td>
                <td className="p-3 font-bold text-blue-800">
                  매장에서 소비세 포함 전액 결제 → 출국 후 사후 환급
                </td>
              </tr>
              <tr>
                <td className="p-3 font-bold">최소 구매 금액</td>
                <td className="p-3">동일 매장·당일 세전 5,000엔</td>
                <td className="p-3">동일 매장·당일 세전 5,000엔 (유지)</td>
              </tr>
              <tr>
                <td className="p-3 font-bold">일반 / 소모품 구분</td>
                <td className="p-3">엄격히 분리 · 소모품 50만 엔 상한</td>
                <td className="p-3 font-bold text-emerald-700">
                  구분 폐지 · 50만 엔 상한 폐지 · 밀봉봉투 폐지
                </td>
              </tr>
              <tr>
                <td className="p-3 font-bold">소비세율</td>
                <td className="p-3">식품 8% / 일반·의약품·주류 10%</td>
                <td className="p-3">식품 8% / 일반·의약품·주류 10% (동일)</td>
              </tr>
              <tr>
                <td className="p-3 font-bold">공항 필수 절차</td>
                <td className="p-3">보안검색 후 출국 심사 전 여권 스캔</td>
                <td className="p-3 font-bold text-rose-700">
                  위탁수하물 부치기 전 세관 키오스크 반출 확인 필수
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Step-by-Step Airport Checklist */}
        <section className="rounded-xl border border-rose-200 bg-rose-50/60 p-5">
          <h3 className="flex items-center gap-1.5 text-base font-black text-rose-900">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            공항 출국 시 절대 실수하면 안 되는 4단계 순서
          </h3>
          <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-800">
            <li className="flex items-start gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-black text-white">
                1
              </span>
              <span>
                <strong>수하물 체크인 전에 세관 키오스크로 직행:</strong>{" "}
                면세로 산 물건을 캐리어 가장 위쪽에 꺼내기 쉽게 넣어둔 상태로
                공항 출발층 면세 반출 확인 키오스크를 먼저 방문하세요. (공항
                도착은 평소보다 30분 일찍 권장)
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-black text-white">
                2
              </span>
              <span>
                <strong>여권(및 QR) 스캔 → 초록불 / 빨간불 판정:</strong>{" "}
                초록불이면 즉시 반출 확인 완료! 빨간불이 뜨면 바로 옆 세관
                카운터에서 실물 확인을 받습니다.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-black text-white">
                3
              </span>
              <span>
                <strong>체크인 카운터에서 캐리어 위탁:</strong> 반출 확인이
                끝난 뒤 항공사 카운터에 수하물을 부치고 보안검색대로 이동합니다.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-black text-white">
                4
              </span>
              <span>
                <strong>환급 수령 (신용카드·모바일 추천):</strong> 세관이
                현금을 직접 주지 않으며, 매장·환급 대행사가 등록된 카드나
                모바일로 자동 환급합니다(현금 수령 대비 수수료 절약).
              </span>
            </li>
          </ol>
        </section>

        {/* Korea Inbound Customs Summary */}
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            한국 입국 시 면세 한도도 같이 챙기세요 (2026 기준)
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">
            <li>
              <strong>기본 면세:</strong> 일반 물품 합계 1인{" "}
              <strong>미화 800달러 이하</strong>
            </li>
            <li>
              <strong>주류 (별도 한도 · 병 수 제한 폐지):</strong> 총 용량{" "}
              <strong>2리터(L) 이하 AND 총 금액 400달러 이하</strong> (예:
              500ml 닛카 위스키 4병 가능!)
            </li>
            <li>
              <strong>향수 (별도 한도):</strong> 총 용량 <strong>100mL 이하</strong>{" "}
              (병 수 제한 없음) · <strong>담배:</strong> 200개비(1보루)
            </li>
            <li>
              <strong>자진신고 혜택:</strong> 한도 초과 시 모바일 세관신고로
              자진신고하면 관세 30%(최대 20만 원) 감면, 미신고 적발 시 40%
              가산세 부과
            </li>
          </ul>
          <div className="mt-4">
            <Link
              href="/shopping/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
            >
              <span>인기 품목 {SHOPPING_CATALOG.items.length}종 사후환급·관세 자동 계산하기</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <div className="space-y-3 pt-2">
          <h3 className="text-base font-extrabold text-slate-900">
            자주 묻는 질문 (FAQ)
          </h3>
          {TAX_FREE_FAQ.map((f) => (
            <div
              key={f.q}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <h4 className="text-sm font-extrabold text-slate-900">
                Q. {f.q}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </article>

      <ManualEditorialAdSlot slotId="tax-free-2026-editorial" />
    </div>
  );
}
