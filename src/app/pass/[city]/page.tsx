import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCityConfig,
  getCityTransit,
  GUIDES,
  isSupportedCity,
  SITE_URL,
  SUPPORTED_CITIES,
} from "@/lib/data";
import { PassCalculatorClient } from "@/components/PassCalculatorClient";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_CITIES.map((city) => ({ city }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  if (!isSupportedCity(city)) return {};
  const config = getCityConfig(city);
  return {
    title: config.passMetaTitle,
    description: config.passMetaDescription,
    alternates: { canonical: `${SITE_URL}/pass/${city}/` },
  };
}

export default async function CityPassPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  if (!isSupportedCity(city)) notFound();

  const config = getCityConfig(city);
  const transit = getCityTransit(city);
  const passGuides = GUIDES.filter(
    (g) => g.section === "pass" && g.cityId === city
  );

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.passFaq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <BreadcrumbJsonLd
        items={[
          { name: "홈", path: "/" },
          { name: `${config.shortNameKo} 교통패스 계산기`, path: `/pass/${city}/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <header className="mt-5">
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-800">
          {config.passHeroBadge}
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {config.passPageTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {config.passPageDescription}
        </p>
      </header>

      <div className="mt-6">
        <PassCalculatorClient key={city} cityId={city} />
      </div>

      {/* Editorial Content Below the Fold (E-E-A-T & AdSense Approval Foundation) */}
      <article className="mt-12 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-black text-slate-900">
          {config.passEditorialHeading}
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          {config.passEditorialIntro}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <caption className="sr-only">
              {config.nameKo} 주요 교통패스 요금 및 포함·제외 노선 비교
            </caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th scope="col" className="p-3 font-extrabold">
                  패스명 (2026 최신)
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  성인 요금
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  핵심 포함
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  치명적 제외 노선
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {transit.passes.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-bold text-slate-900">{p.nameKo}</td>
                  <td className="p-3 font-extrabold text-blue-700 tabular-nums">
                    ¥{p.priceJpy.toLocaleString("ko-KR")}
                  </td>
                  <td className="p-3">{p.pros[0]}</td>
                  <td className="p-3 text-rose-700">{p.caveat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="pt-2 text-base font-extrabold text-slate-900">
          자주 묻는 질문 (FAQ)
        </h3>
        <div className="space-y-3">
          {config.passFaq.map((f) => (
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

        {passGuides.length > 0 ? (
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-sm font-extrabold text-slate-900">
              함께 보면 좋은 {config.shortNameKo} 교통 심층 비교 가이드
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {passGuides.map((g) => (
                <Link
                  key={g.slug}
                  href={`/pass/${city}/${g.slug}/`}
                  className="rounded-xl border border-slate-200 p-3.5 hover:border-blue-400 transition-colors"
                >
                  <div className="text-xs font-extrabold text-slate-900">
                    {g.title}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                    {g.summaryVerdict}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </article>

      <ManualEditorialAdSlot slotId={`pass-${city}-editorial`} />
    </div>
  );
}
