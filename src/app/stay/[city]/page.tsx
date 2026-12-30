import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCityConfig,
  getCityStay,
  isSupportedCity,
  SITE_URL,
  SUPPORTED_CITIES,
} from "@/lib/data";
import { StayMatcherClient } from "@/components/StayMatcherClient";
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
    title: config.stayMetaTitle,
    description: config.stayMetaDescription,
    alternates: { canonical: `${SITE_URL}/stay/${city}/` },
  };
}

export default async function CityStayPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  if (!isSupportedCity(city)) notFound();

  const config = getCityConfig(city);
  const stayData = getCityStay(city);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.stayFaq.map((f) => ({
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
          { name: `${config.shortNameKo} 숙소 매칭기`, path: `/stay/${city}/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <header className="mt-5">
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800">
          {config.stayHeroBadge}
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {config.stayPageTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {config.stayPageDescription}
        </p>
      </header>

      <div className="mt-6">
        <StayMatcherClient key={city} cityId={city} />
      </div>

      {/* Editorial Comparison Table (E-E-A-T + AdSense Foundation) */}
      <article className="mt-12 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-black text-slate-900">
          {config.stayEditorialHeading}
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-left text-xs">
            <caption className="sr-only">
              {config.nameKo} 주요 숙소 권역별 공항 접근성 및 추천 스타일 비교
            </caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th scope="col" className="p-3 font-extrabold">
                  권역
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  공항 직통
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  최적 여행 스타일
                </th>
                <th scope="col" className="p-3 font-extrabold">
                  심층 가이드
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {stayData.zones.map((z) => (
                <tr key={z.id}>
                  <td className="p-3 font-extrabold text-slate-900">
                    {z.nameKo}
                  </td>
                  <td className="p-3">{z.airportRoute}</td>
                  <td className="p-3">{z.bestFor}</td>
                  <td className="p-3">
                    <Link
                      href={`/stay/${city}/${z.slug}/`}
                      className="font-bold text-blue-700 hover:underline"
                    >
                      상세 보기 →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="text-base font-extrabold text-slate-900">
            자주 묻는 질문 (FAQ)
          </h3>
          {config.stayFaq.map((f) => (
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

      <ManualEditorialAdSlot slotId={`stay-${city}-editorial`} />
    </div>
  );
}
