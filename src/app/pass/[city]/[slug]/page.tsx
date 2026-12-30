import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  getCityConfig,
  GUIDES,
  isSupportedCity,
  SITE_URL,
} from "@/lib/data";
import { AffiliateCard } from "@/components/AffiliateCta";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

const PASS_GUIDES = GUIDES.filter(
  (g) => g.section === "pass" && isSupportedCity(g.cityId)
);

export const dynamicParams = false;

export function generateStaticParams() {
  return PASS_GUIDES.map((g) => ({ city: g.cityId, slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}): Promise<Metadata> {
  const { city, slug } = await params;
  const guide = PASS_GUIDES.find((g) => g.cityId === city && g.slug === slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `${SITE_URL}/pass/${city}/${guide.slug}/` },
  };
}

export default async function CityPassGuideDetailPage({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}) {
  const { city, slug } = await params;
  if (!isSupportedCity(city)) notFound();

  const guide = PASS_GUIDES.find((g) => g.cityId === city && g.slug === slug);
  if (!guide) notFound();

  const config = getCityConfig(city);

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
          { name: `${config.shortNameKo} 교통패스`, path: `/pass/${city}/` },
          { name: guide.title, path: `/pass/${city}/${guide.slug}/` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DisclosureBar compact />

      <div className="mt-4">
        <Link
          href={`/pass/${city}/`}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{" "}
          {config.shortNameKo} 교통패스 계산기로 돌아가기
        </Link>
      </div>

      <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
          <span>{config.shortNameKo} 교통 심층 비교</span>
          <span className="text-slate-300">·</span>
          <span className="text-slate-400">검증일 {guide.updatedAt}</span>
        </div>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{guide.description}</p>

        {/* TL;DR Verdict Box */}
        <div className="mt-5 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> 결론 요약
          </div>
          <p className="mt-1 text-sm font-bold leading-relaxed text-slate-900">
            {guide.summaryVerdict}
          </p>
        </div>

        {/* Interactive Calculator Bridge */}
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-blue-700 p-4 text-white sm:flex-row sm:items-center">
          <div className="text-xs sm:text-sm font-bold">
            내 실제 {config.shortNameKo} 3박4일 일정으로 손익을 30초 만에 계산해
            보세요
          </div>
          <Link
            href={`/pass/${city}/`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-blue-800 hover:bg-blue-50"
          >
            <span>본전 계산기 실행</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Body Sections */}
        <div className="mt-7 space-y-6">
          {guide.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="text-lg font-extrabold text-slate-900">
                {sec.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {sec.body}
              </p>
              {sec.bullets ? (
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  {sec.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        {/* Affiliate Execution Cards */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="text-sm font-extrabold text-slate-900">
            관련 티켓·패스 사전 예약 확인
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guide.ctaAffiliateIds.map((id) => (
              <AffiliateCard
                key={id}
                refId={id}
                source={`guide_pass_${city}_${guide.slug}`}
              />
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="text-base font-extrabold text-slate-900">
            자주 묻는 질문
          </h2>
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

      <ManualEditorialAdSlot slotId={`guide-pass-${city}-${guide.slug}`} />
    </div>
  );
}
