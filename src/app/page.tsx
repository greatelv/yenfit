import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  TrainFront,
  Wallet,
} from "lucide-react";
import {
  CITY_CONFIGS,
  formatJpy,
  formatKrw,
  FX_FALLBACK,
  GUIDES,
  isSupportedCity,
  SHOPPING_CATALOG,
  SITE_NAME,
  SITE_URL,
  SUPPORTED_CITIES,
} from "@/lib/data";
import { compareSingleItem } from "@/lib/shopping-engine";
import {
  DisclosureBar,
  ManualEditorialAdSlot,
} from "@/components/DisclosureBar";

export default function HomePage() {
  const topDeals = SHOPPING_CATALOG.items
    .map((item) => compareSingleItem(item, FX_FALLBACK, "card"))
    .filter((c) => c.verdict === "buy_japan")
    .sort((a, b) => b.savingsKrwWithRefund - a.savingsKrwWithRefund)
    .slice(0, 8);

  const fukuokaGuides = GUIDES.filter((g) => g.cityId === "fukuoka").slice(
    0,
    3
  );
  const tokyoGuides = GUIDES.filter((g) => g.cityId === "tokyo").slice(0, 3);
  const osakaGuides = GUIDES.filter((g) => g.cityId === "osaka").slice(0, 2);
  const featuredGuides = [...fukuokaGuides, ...tokyoGuides, ...osakaGuides];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: "TravelApplication",
    operatingSystem: "Web",
    inLanguage: "ko",
    description:
      "오사카·도쿄·후쿠오카 교통패스 일차별 본전 계산기, 동선 숙소 권역 매칭기, 2026.11 일본 신 사후환급제 한·일 쇼핑 가격비교 무료 웹앱",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <DisclosureBar compact />

      {/* Hero Section */}
      <section className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-md sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/30">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> 오사카 ·
            도쿄 · 후쿠오카 3대 도시 오픈 · 2026 최신 패스 & 신 사후환급제 반영
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-blue-200 tabular-nums">
            기준 환율 100엔 ≈ {Math.round(FX_FALLBACK.jpyToKrw * 100)}원
          </span>
        </div>

        <h1 className="mt-4 max-w-3xl text-2xl font-black leading-tight tracking-tight sm:text-4xl">
          일본 여행·쇼핑에서{" "}
          <span className="text-emerald-400">손해 보지 않는 선택</span>을
          <br className="hidden sm:block" /> 30초 만에 숫자로 계산하세요
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          패스 사면 오히려 손해인 일정은 단호하게 &ldquo;사지 마세요&rdquo;라고
          알려줍니다. 오사카·도쿄·후쿠오카 일차별 교통패스 본전 계산부터 동선
          최적 숙소, 2026년 11월 개편된 일본 사후환급 쇼핑 비교까지 로그인 없이
          무료로 계산하세요.
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link
            href="/pass/osaka/"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-blue-500 transition-colors"
          >
            <TrainFront className="h-4 w-4" aria-hidden="true" />
            <span>오사카 패스</span>
          </Link>
          <Link
            href="/pass/tokyo/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-500 transition-colors"
          >
            <TrainFront className="h-4 w-4" aria-hidden="true" />
            <span>도쿄 패스</span>
          </Link>
          <Link
            href="/pass/fukuoka/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-sm hover:bg-emerald-400 transition-colors"
          >
            <TrainFront className="h-4 w-4" aria-hidden="true" />
            <span>후쿠오카·규슈 패스</span>
            <span className="rounded-full bg-slate-950 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">
              NEW
            </span>
          </Link>
          <Link
            href="/shopping/"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <ShoppingBag
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
            <span>한·일 쇼핑 가격비교 & 면세</span>
          </Link>
          <Link
            href="/tax-free-2026/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition-colors"
          >
            <ReceiptText
              className="h-4 w-4 text-amber-300"
              aria-hidden="true"
            />
            <span>2026.11 사후환급제 가이드</span>
          </Link>
        </div>
      </section>

      {/* 4 Core Interactive Tools Grid */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900">
            출국 전 4단계 손익 계산기 (오사카·도쿄·후쿠오카 자동 연동)
          </h2>
          <div className="flex items-center gap-1.5 text-xs">
            <Link
              href="/stay/fukuoka/"
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-extrabold text-emerald-800 hover:bg-emerald-100 transition-colors"
            >
              <span>후쿠오카·유후인 숙소 매칭 바로가기</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* STEP 1: Multi-City Pass Calculator */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-blue-400 hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <TrainFront className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-extrabold text-slate-400">
                  STEP 1
                </span>
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900">
                교통패스 본전 계산기
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                오사카 주유·레일웨이, 도쿄 서브웨이·하코네, 후쿠오카 JR
                북규슈·산큐패스를 단품과 일차별 비교
              </p>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {SUPPORTED_CITIES.map((cid) => (
                <Link
                  key={cid}
                  href={`/pass/${cid}/`}
                  className={`inline-flex items-center justify-center gap-0.5 rounded-lg px-2 py-2 text-xs font-extrabold transition-colors ${
                    cid === "fukuoka"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-blue-700 text-white hover:bg-blue-800"
                  }`}
                >
                  <span>{CITY_CONFIGS[cid].shortNameKo}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* STEP 2: Multi-City Stay Matcher */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-extrabold text-slate-400">
                  STEP 2
                </span>
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900">
                동선 숙소 권역 매칭기
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                오사카(난바·우메다), 도쿄(신주쿠·긴자·우에노),
                후쿠오카(하카타·텐진·유후인) 권역·호텔 TOP 4 매칭
              </p>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {SUPPORTED_CITIES.map((cid) => (
                <Link
                  key={cid}
                  href={`/stay/${cid}/`}
                  className={`inline-flex items-center justify-center gap-0.5 rounded-lg px-2 py-2 text-xs font-extrabold transition-colors ${
                    cid === "fukuoka"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-indigo-700 text-white hover:bg-indigo-800"
                  }`}
                >
                  <span>{CITY_CONFIGS[cid].shortNameKo}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* STEP 3 & STEP 4 */}
          {[
            {
              step: "STEP 3",
              href: "/shopping/",
              icon: ShoppingBag,
              color: "text-emerald-700 bg-emerald-50",
              title: "2026 신 사후환급 쇼핑",
              desc: "식품 8%·일반 10% 공항 환급액과 한국 시중가 비교 + 입국 면세 한도(800달러/2L) 자동 경고",
            },
            {
              step: "STEP 4",
              href: "/budget/",
              icon: Wallet,
              color: "text-amber-700 bg-amber-50",
              title: "총예산표 & 카톡 공유",
              desc: "교통·숙소·식비·쇼핑을 1인 경비로 합산해 회원가입 없이 링크 하나로 동행자 공유",
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tool.color}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-400">
                      {tool.step}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-slate-900 group-hover:text-blue-700">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {tool.desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-blue-700">
                  <span>바로 계산하기</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2026.11 New Tax-Free Alert Banner */}
      <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">
            2026년 11월 1일 전면 시행
          </span>
          <h2 className="mt-1.5 text-base font-black text-slate-900">
            일본 면세, 이제 매장에서 할인 안 해줍니다! (공항 사후환급제 전환)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">
            매장에서 8%/10% 소비세 포함 전액을 결제하고, 출국 시{" "}
            <strong>위탁수하물 부치기 전 공항 세관 키오스크 반출 확인</strong>을
            거쳐 환급받습니다. 밀봉봉투·50만 엔 한도는 폐지되었지만, 출국 전
            개봉·섭취 시 영수증 전체 환급이 취소됩니다.
          </p>
        </div>
        <Link
          href="/tax-free-2026/"
          className="mt-3 inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 sm:mt-0"
        >
          <span>환급액 계산 & 절차 보기</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>

      {/* Top Yen-Advantage Shopping Deals */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              오늘 환율 기준 한국보다 압도적으로 싼 일본 쇼핑 TOP 8
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              2026.11 사후환급(카드 0% 수수료) 적용 기준 · 총{" "}
              {SHOPPING_CATALOG.items.length}개 품목 실시간 비교 가능
            </p>
          </div>
          <Link
            href="/shopping/"
            className="text-xs font-extrabold text-blue-700 hover:underline"
          >
            전체 {SHOPPING_CATALOG.items.length}개 보기 →
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {topDeals.map((deal) => (
            <Link
              key={deal.item.slug}
              href={`/shopping/${deal.item.slug}/`}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-emerald-400 hover:shadow-md"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="rounded bg-emerald-100 px-2 py-0.5 font-extrabold text-emerald-800">
                  {deal.savingsPctWithRefund}% 저렴
                </span>
                <span className="font-semibold text-slate-400">
                  소비세 {Math.round(deal.item.consumptionTaxRate * 100)}%
                </span>
              </div>
              <h3 className="mt-2 line-clamp-2 text-sm font-extrabold text-slate-900">
                {deal.item.nameKo}
              </h3>
              <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                <div>
                  <div className="text-[10px] text-slate-400">일본 환급후</div>
                  <div className="text-sm font-black text-blue-700 tabular-nums">
                    {formatKrw(deal.netJpPaidKrwWithRefund)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400">국내 참고가</div>
                  <div className="text-xs font-bold text-slate-400 line-through tabular-nums">
                    {formatKrw(deal.krRefMedianKrw)}
                  </div>
                </div>
              </div>
              <div className="mt-1.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                약 {formatKrw(deal.savingsKrwWithRefund)} 절약 (매장가{" "}
                {formatJpy(deal.effectiveJpTaxIncludedJpy)})
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Deep SEO Editorial Guides (Fukuoka + Tokyo + Osaka) */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              2026 후쿠오카·도쿄·오사카 여행 실전 비교 가이드
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              JR 북규슈·산큐패스·유후인 료칸부터 도쿄 서브웨이·하코네, 오사카
              주유패스·라피트까지 핵심 정리
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-extrabold">
            <Link
              href="/pass/fukuoka/"
              className="text-emerald-700 hover:underline"
            >
              후쿠오카 계산기 →
            </Link>
            <Link href="/pass/tokyo/" className="text-indigo-700 hover:underline">
              도쿄 계산기 →
            </Link>
            <Link href="/pass/osaka/" className="text-blue-700 hover:underline">
              오사카 계산기 →
            </Link>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {featuredGuides.map((guide) => {
            const cityLabel = isSupportedCity(guide.cityId)
              ? CITY_CONFIGS[guide.cityId].shortNameKo
              : guide.cityId;
            const badgeClass =
              guide.cityId === "fukuoka"
                ? "bg-emerald-100 text-emerald-800"
                : guide.cityId === "tokyo"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-blue-100 text-blue-800";
            return (
              <Link
                key={`${guide.section}-${guide.cityId}-${guide.slug}`}
                href={`/${guide.section}/${guide.cityId}/${guide.slug}/`}
                className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 transition-colors"
              >
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className={`rounded px-1.5 py-0.5 font-extrabold ${badgeClass}`}>
                    {cityLabel}
                  </span>
                  <span className="text-blue-700">
                    {guide.section === "pass" ? "교통패스" : "숙소권역"}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-400">
                    {guide.readMinutes}분 읽기
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
                  {guide.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {guide.summaryVerdict}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Neutrality & Trust Strip */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-black text-slate-900">
          엔핏(YenFit)이 여행 블로그·OTA와 다른 3가지 원칙
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs leading-relaxed text-slate-600">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <strong className="text-slate-900">
                손해 패스·손해 쇼핑 솔직 차단
              </strong>
              <p className="mt-1">
                본전이 안 나오는 패스는 사지 말라고 판정하고, 국내 온라인이 더 싼
                쇼핑템은 무겁게 들고 오지 말라고 안내합니다.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <strong className="text-slate-900">
                회원가입·개인정보 수집 Zero
              </strong>
              <p className="mt-1">
                로그인 없이 브라우저에 자동 저장되며, URL 하나로 카카오톡
                동행자와 일정·쇼핑·예산표를 즉시 공유합니다.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <strong className="text-slate-900">
                2026 최신 요금·세법 분기 검증
              </strong>
              <p className="mt-1">
                도쿄 서브웨이·JR 도쿠나이·N&apos;EX 2026.03 개정, JR
                북규슈·산큐패스 개정, 오사카 주유패스 3,500엔 인상, 2026.11
                사후환급제와 한국 2L 주류 면세 기준을 정확히 반영합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ManualEditorialAdSlot slotId="home-bottom-editorial" />
    </div>
  );
}
