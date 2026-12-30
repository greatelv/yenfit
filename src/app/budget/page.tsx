import type { Metadata } from "next";
import { buildBudgetMetadata } from "@/lib/budget-og";
import { BudgetReportClient } from "@/components/BudgetReportClient";
import { DisclosureBar } from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ s?: string | string[] }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const encoded = Array.isArray(params.s) ? params.s[0] : params.s;
  return buildBudgetMetadata(encoded);
}

export default function BudgetPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <BreadcrumbJsonLd
        items={[
          { name: "홈", path: "/" },
          { name: "일본 여행 총예산 & 출국 체크리스트", path: "/budget/" },
        ]}
      />
      <DisclosureBar compact />

      <header className="mt-5">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
          무로그인 URL 압축 공유 · 카카오 인앱브라우저 대응
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          내 일본 여행 총예산 & 출국 체크리스트
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          오사카·도쿄·후쿠오카 계산기에서 산출한 최적 교통비·숙소 단가·쇼핑
          사후환급 바구니가 자동으로 합산됩니다. 링크를 복사해 카카오톡 동행자나
          나에게 보내기로 저장하세요.
        </p>
      </header>

      <div className="mt-6">
        <BudgetReportClient />
      </div>
    </div>
  );
}
