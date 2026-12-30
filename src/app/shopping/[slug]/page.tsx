import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";
import {
  getShoppingItem,
  SHOPPING_CATALOG,
  SITE_URL,
} from "@/lib/data";
import { ShoppingItemDetailClient } from "@/components/ShoppingItemDetailClient";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

export const dynamicParams = false;

export function generateStaticParams() {
  return SHOPPING_CATALOG.items.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getShoppingItem(slug);
  if (!item) return {};
  return {
    title: `${item.nameKo} 일본 가격 vs 한국 가격 비교 (2026 사후환급 반영)`,
    description: `${item.nameKo}(${item.nameJa}) 일본 현지 평균가(세금포함 ¥${item.jpPriceTaxIncluded.toLocaleString("ko-KR")})와 2026.11 신 사후환급(${Math.round(item.consumptionTaxRate * 100)}%) 실구매가를 한국 시중 참고가와 실시간 환율로 비교합니다.`,
    alternates: { canonical: `${SITE_URL}/shopping/${item.slug}/` },
  };
}

export default async function ShoppingItemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getShoppingItem(slug);
  if (!item) notFound();

  const related = SHOPPING_CATALOG.items
    .filter((i) => i.category === item.category && i.slug !== item.slug)
    .slice(0, 4);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: item.faq.map((f) => ({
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
          { name: "한·일 쇼핑 가격비교", path: "/shopping/" },
          { name: item.nameKo, path: `/shopping/${item.slug}/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <div className="mt-4">
        <Link
          href="/shopping/"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 전체 한·일 쇼핑 가격비교로 돌아가기
        </Link>
      </div>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
          <span>데이터 검증일 {item.lastVerifiedAt}</span>
          <span>·</span>
          <span>{item.jpPriceSource}</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {item.nameKo} — 일본 vs 한국 가격 비교
        </h1>
        <p className="mt-1 text-sm text-slate-500">{item.nameJa}</p>
      </header>

      <div className="mt-5">
        <ShoppingItemDetailClient item={item} />
      </div>

      {/* Rich Editorial Detail Section (E-E-A-T + AdSense safe) */}
      <article className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <section>
          <h2 className="text-lg font-extrabold text-slate-900">
            실전 구매 팁 & 2026 사후환급 주의사항
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {item.editorialTip}
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
              <MapPin className="h-3.5 w-3.5 text-blue-700" />
              주요 추천 구매처
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.recommendedStores.map((store) => (
                <span
                  key={store}
                  className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs"
                >
                  {store}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              세율 & 한국 입국 면세 구분
            </h3>
            <ul className="mt-2 space-y-1 text-xs text-slate-700">
              <li>
                일본 소비세:{" "}
                <strong>{Math.round(item.consumptionTaxRate * 100)}%</strong> (
                {item.isTaxFreeEligible
                  ? "세전 5,000엔 합산 시 사후환급 대상"
                  : "일반 면세 제외 매장 품목"}
                )
              </li>
              <li>
                한국 입국 관세 구분:{" "}
                <strong>
                  {item.customsCategory === "alcohol"
                    ? `주류 별도 한도 (${item.alcoholVolumeMl}mL / 2L·400달러 이내)`
                    : item.customsCategory === "perfume"
                      ? `향수 별도 한도 (${item.perfumeVolumeMl}mL / 100mL 이내)`
                      : "일반 휴대품 기본 한도 ($800 이내)"}
                </strong>
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            자주 묻는 질문 (FAQ)
          </h2>
          <div className="mt-3 space-y-3">
            {item.faq.map((f) => (
              <div
                key={f.q}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <h3 className="text-sm font-extrabold text-slate-900">
                  Q. {f.q}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {f.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {related.length > 0 ? (
          <section className="border-t border-slate-100 pt-5">
            <h2 className="text-sm font-extrabold text-slate-900">
              같은 카테고리 함께 비교할 품목
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/shopping/${r.slug}/`}
                  className="rounded-xl border border-slate-200 p-3 hover:border-blue-400 transition-colors"
                >
                  <div className="text-xs font-extrabold text-slate-900">
                    {r.nameKo}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    일본 ¥{r.jpPriceTaxIncluded.toLocaleString("ko-KR")} vs 국내
                    참고 {r.krRefPriceRange.median.toLocaleString("ko-KR")}원
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </article>

      <ManualEditorialAdSlot slotId={`shopping-item-${item.slug}`} />
    </div>
  );
}
