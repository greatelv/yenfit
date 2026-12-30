import type { Metadata } from "next";
import { SHOPPING_CATALOG, SITE_URL } from "@/lib/data";
import { ShoppingExplorerClient } from "@/components/ShoppingExplorerClient";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

export const metadata: Metadata = {
  title: `일본 돈키호테·위스키 한·일 가격비교 & 2026 신 사후환급 면세 계산기 (${SHOPPING_CATALOG.items.length}종)`,
  description:
    "카베진, 샤론파스, 히비키, 닛카 프롬 더 배럴, 시로 향수, 포터까지! 오늘 환율과 2026년 11월 일본 신 사후환급제(식품 8%·일반 10%)를 반영해 한국보다 진짜 싼 쇼핑템만 골라보세요.",
  alternates: { canonical: `${SITE_URL}/shopping/` },
};

export default function ShoppingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <BreadcrumbJsonLd
        items={[
          { name: "홈", path: "/" },
          { name: "한·일 쇼핑 가격비교 & 사후환급 바구니", path: "/shopping/" },
        ]}
      />
      <DisclosureBar compact />

      <header className="mt-5">
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
          2026.11 신 사후환급제 · 한국 2L 주류 면세 완벽 반영
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          한·일 쇼핑 가격비교 & 사후환급 바구니
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          일본 현지에서 사면 압도적으로 싼 품목과 무겁게 들고 올 필요 없이 한국
          온라인에서 사는 편이 나은 품목을 숫자로 판별합니다. 매장에서 실제
          가격표를 눌러 바로 수정해 보세요.
        </p>
      </header>

      <div className="mt-6">
        <ShoppingExplorerClient />
      </div>

      <article className="mt-12 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs leading-relaxed text-slate-600 sm:p-8">
        <h2 className="text-lg font-black text-slate-900">
          일본 쇼핑 실전 절약 3원칙 (2026 기준)
        </h2>
        <p>
          <strong>1. 소비세 8%와 10%를 구분해 계산하세요:</strong> 과자·라멘·차
          등 테이크아웃 식품은 경감세율 8%, 의약품·화장품·주류·의류·전자제품은
          10%가 적용됩니다. 동일 매장·당일 합산 세전 5,000엔을 넘기면 공항
          반출 확인을 통해 환급받을 수 있습니다.
        </p>
        <p>
          <strong>2. 부피·무게 대비 절약액을 따지세요:</strong> 컵라면·클렌징폼
          대용량처럼 차액이 1,000~2,000원뿐인 품목은 위탁수하물 공간만 차지합니다.
          같은 자리에 위스키·의약품·향수·패션 아이템을 담는 편이 10배 이상
          유리합니다.
        </p>
        <p>
          <strong>3. 한국 입국 주류 면세는 2L · 400달러(병 수 무제한):</strong>{" "}
          500ml 위스키 4병(총 2L)도 400달러 이하라면 전액 면세됩니다. 단, 2L나
          400달러 중 하나라도 초과하면 과세 대상이 되니 위 바구니의 입국 면세
          모니터로 미리 확인하세요.
        </p>
      </article>

      <ManualEditorialAdSlot slotId="shopping-hub-editorial" />
    </div>
  );
}
