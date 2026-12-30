import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import {
  buildHotelDeepLink,
  formatKrw,
  getCityConfig,
  getCityStay,
  GUIDES,
  isSupportedCity,
  SITE_URL,
} from "@/lib/data";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

const STAY_GUIDES = GUIDES.filter(
  (g) => g.section === "stay" && isSupportedCity(g.cityId)
);

export const dynamicParams = false;

export function generateStaticParams() {
  return STAY_GUIDES.map((g) => ({ city: g.cityId, slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}): Promise<Metadata> {
  const { city, slug } = await params;
  const guide = STAY_GUIDES.find((g) => g.cityId === city && g.slug === slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `${SITE_URL}/stay/${city}/${guide.slug}/` },
  };
}

export default async function CityStayAreaDetailPage({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}) {
  const { city, slug } = await params;
  if (!isSupportedCity(city)) notFound();

  const stayData = getCityStay(city);
  const config = getCityConfig(city);
  const guide = STAY_GUIDES.find((g) => g.cityId === city && g.slug === slug);
  const zone = stayData.zones.find((z) => z.slug === slug);
  if (!guide || !zone) notFound();

  const hotels = stayData.hotels.filter((h) => h.zoneId === zone.id);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faq.map((f) => ({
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
          { name: `${config.shortNameKo} 숙소 매칭기`, path: `/stay/${city}/` },
          { name: zone.nameKo, path: `/stay/${city}/${guide.slug}/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <div className="mt-4">
        <Link
          href={`/stay/${city}/`}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{" "}
          {config.shortNameKo} 동선 숙소 매칭기로 돌아가기
        </Link>
      </div>

      <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <span className="text-xs font-bold text-indigo-700">
          {config.shortNameKo} 숙소 권역 가이드 · 검증일 {guide.updatedAt}
        </span>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{zone.editorialSummary}</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-emerald-50/70 p-4 text-xs">
            <div className="font-extrabold text-emerald-900">장점</div>
            <ul className="mt-2 space-y-1 text-slate-700">
              {zone.pros.map((p) => (
                <li key={p} className="flex items-start gap-1.5">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 text-xs">
            <div className="font-extrabold text-slate-800">아쉬운 점</div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-600">
              {zone.cons.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Guide Body Sections */}
        {guide.sections.length > 0 ? (
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            {guide.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="text-base font-extrabold text-slate-900">
                  {sec.heading}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {sec.body}
                </p>
                {sec.bullets ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        ) : null}

        {/* Hotels in this Zone */}
        <div className="mt-8">
          <h2 className="text-lg font-extrabold text-slate-900">
            {zone.nameKo} 검증 추천 호텔 TOP 4
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {hotels.map((h) => (
              <div
                key={h.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-extrabold text-blue-700">
                      {h.conceptTag}
                    </span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      {formatKrw(h.priceRangeKrw.min)}~
                      {formatKrw(h.priceRangeKrw.max)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                    {h.nameKo}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {h.stationNameKo} 도보 {h.walkFromStationMin}분
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {h.oneLineReason}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a
                    href={buildHotelDeepLink(h.tripAffiliateRefId, h.nameEn)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
                  >
                    트립닷컴{" "}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={buildHotelDeepLink(h.agodaAffiliateRefId, h.nameEn)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    아고다{" "}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="text-base font-extrabold text-slate-900">FAQ</h2>
          <div className="mt-3 space-y-3">
            {guide.faq.map((f) => (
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
        </div>
      </article>

      <ManualEditorialAdSlot slotId={`guide-stay-${city}-${guide.slug}`} />
    </div>
  );
}
