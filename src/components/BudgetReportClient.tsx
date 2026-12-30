"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  PlaneTakeoff,
  Share2,
  Smartphone,
  Square,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  CITY_CONFIGS,
  formatJpy,
  formatKrw,
  getCityConfig,
  getCityTransit,
  isSupportedCity,
  SHOPPING_CATALOG,
  SUPPORTED_CITIES,
  type SupportedCityId,
} from "@/lib/data";
import { calculateCityPassRoi } from "@/lib/pass-engine";
import { calculateBasketSummary } from "@/lib/shopping-engine";
import {
  decodeSharedState,
  encodeSharedState,
  FOOD_DAILY_JPY,
  type YenFitSharedState,
} from "@/lib/share-state";
import { exportSummaryCardPng } from "@/lib/card-export";
import {
  calculateFxScenarios,
  getCityStayTripAffiliateId,
  getCityThemeParkAffiliateIds,
  getRecommendedEsimPlan,
} from "@/lib/budget-utils";
import { useYenFit } from "./YenFitProvider";
import { AffiliateCard } from "./AffiliateCta";

const CATALOG_MAP = new Map(SHOPPING_CATALOG.items.map((i) => [i.slug, i]));

const emptySubscribe = () => () => {};
function getShareParamClient(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("s");
}
const getShareParamServer = () => null;

const DEPARTURE_CHECKLIST = [
  {
    id: "vjw",
    title: "비짓재팬웹(Visit Japan Web) 입국·세관 QR 등록",
    desc: "출국 24시간 전까지 여권·숙소 주소 등록 완료",
  },
  {
    id: "esim",
    title: "일본 eSIM 사전 구매 및 설치 (Airalo 등)",
    desc: "유심 교체 없이 착륙 즉시 5G 개통",
    affiliateRefId: "airalo-japan-esim",
  },
  {
    id: "express",
    title: "공항 특급열차 또는 추천 패스 QR 예매",
    desc: "현장 줄서기 없이 모바일 QR로 할인 탑승",
    affiliateRefId: "klook-rapit",
  },
  {
    id: "taxfree-rule",
    title: "2026.11 신 사후환급제 숙지 (위탁수하물 전 공항 키오스크 확인)",
    desc: "면세 구매품은 출국 전 개봉·섭취 금지",
  },
  {
    id: "adapter",
    title: "일본 110V 돼지코 어댑터 & 멀티탭 챙기기",
    desc: "호텔 콘센트 부족 대비",
    affiliateRefId: "coupang-travel-adapter",
  },
  {
    id: "powerbank",
    title: "기내 반입용 고속 보조배터리 (위탁수하물 절대 금지)",
    desc: "구글맵·QR 패스·면세 계산 배터리 필수",
    affiliateRefId: "coupang-powerbank",
  },
  {
    id: "compression",
    title: "캐리어 압축 파우치 (돈키호테 쇼핑 공간 확보)",
    desc: "부피 줄이고 귀국 쇼핑 공간 2배 확보",
    affiliateRefId: "coupang-compression-bag",
  },
];

export function BudgetReportClient() {
  const {
    effectiveFx,
    state: localState,
    inAppBrowser,
    updateState,
    toggleChecklistItem,
    replaceFullState,
  } = useYenFit();

  const shareParam = useSyncExternalStore(
    emptySubscribe,
    getShareParamClient,
    getShareParamServer
  );
  const [dismissedShared, setDismissedShared] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedCopy, setSavedCopy] = useState(false);
  const [exportStatus, setExportStatus] = useState<"idle" | "saving" | "saved">(
    "idle"
  );

  const sharedPayload = useMemo<YenFitSharedState | null>(() => {
    if (dismissedShared || !shareParam) return null;
    return decodeSharedState(shareParam);
  }, [dismissedShared, shareParam]);

  const activeState = sharedPayload ?? localState;
  const isViewingShared = sharedPayload !== null;

  const activeCity: SupportedCityId = isSupportedCity(activeState.city)
    ? activeState.city
    : "osaka";
  const cityConfig = useMemo(() => getCityConfig(activeCity), [activeCity]);

  const fxToUse = useMemo(() => {
    if (activeState.customRate100Jpy && activeState.customRate100Jpy > 0) {
      const jpyToKrw = activeState.customRate100Jpy / 100;
      return {
        ...effectiveFx,
        jpyToKrw,
        jpyToUsd: jpyToKrw / effectiveFx.usdToKrw,
      };
    }
    return effectiveFx;
  }, [activeState.customRate100Jpy, effectiveFx]);

  const passResult = useMemo(
    () =>
      calculateCityPassRoi(activeCity, {
        days: activeState.days,
        baseZoneId: activeState.baseZoneId,
        airportMode: activeState.airportMode,
        dayPlans: activeState.dayPlans,
        jpyToKrw: fxToUse.jpyToKrw,
      }),
    [activeCity, activeState, fxToUse.jpyToKrw]
  );

  const basketSummary = useMemo(
    () =>
      calculateBasketSummary(
        activeState.basket,
        CATALOG_MAP,
        fxToUse,
        activeState.refundMethod
      ),
    [activeState.basket, activeState.refundMethod, fxToUse]
  );

  const nights = Math.max(1, activeState.days - 1);
  const adults = Math.max(1, activeState.adults);

  // Per-person budget breakdown (KRW)
  const transitPerPersonKrw = passResult.bestStrategy.totalKrw;
  const stayTotalRoomKrw = nights * activeState.stayPerNightKrw;
  const stayPerPersonKrw = Math.round(stayTotalRoomKrw / adults);
  const foodPerPersonJpy =
    FOOD_DAILY_JPY[activeState.foodTier].jpy * activeState.days;
  const foodPerPersonKrw = Math.round(foodPerPersonJpy * fxToUse.jpyToKrw);
  const shoppingPerPersonKrw = basketSummary.netFinalCostKrw;

  const totalPerPersonKrw =
    transitPerPersonKrw +
    stayPerPersonKrw +
    foodPerPersonKrw +
    shoppingPerPersonKrw;
  const totalGroupKrw =
    transitPerPersonKrw * adults +
    stayTotalRoomKrw +
    foodPerPersonKrw * adults +
    shoppingPerPersonKrw * adults;

  const totalPerPersonJpy = Math.round(totalPerPersonKrw / fxToUse.jpyToKrw);

  const fxScenarios = useMemo(
    () =>
      calculateFxScenarios(totalPerPersonKrw, totalGroupKrw, fxToUse.jpyToKrw),
    [totalPerPersonKrw, totalGroupKrw, fxToUse.jpyToKrw]
  );

  const esimRec = useMemo(
    () => getRecommendedEsimPlan(activeState.days),
    [activeState.days]
  );

  const tripStayAffiliateId = useMemo(
    () => getCityStayTripAffiliateId(activeCity, activeState.baseZoneId),
    [activeCity, activeState.baseZoneId]
  );

  const d14AffiliateIds = useMemo(() => {
    const primaryPassId =
      passResult.bestStrategy.affiliateIds[0] ??
      cityConfig.checklistExpressFallbackAffiliateId;
    const themeParkIds = getCityThemeParkAffiliateIds(activeCity);
    return Array.from(new Set([primaryPassId, ...themeParkIds]));
  }, [
    activeCity,
    cityConfig.checklistExpressFallbackAffiliateId,
    passResult.bestStrategy.affiliateIds,
  ]);

  const baseZoneLabel =
    cityConfig.baseZoneOptions.find((z) => z.id === activeState.baseZoneId)
      ?.label ?? cityConfig.shortNameKo;

  const shareUrl = useMemo(() => {
    const encoded = encodeSharedState(activeState);
    if (typeof window === "undefined") return `/budget/?s=${encoded}`;
    return `${window.location.origin}/budget/?s=${encoded}`;
  }, [activeState]);

  const handleSaveCardPng = async () => {
    if (exportStatus === "saving") return;
    setExportStatus("saving");
    const rate100 = Math.round(fxToUse.jpyToKrw * 100);
    const lowScenario = fxScenarios[0];
    const highScenario = fxScenarios[2];
    const ok = await exportSummaryCardPng({
      badge: `${cityConfig.nameKo} ${nights}박${activeState.days}일 · 성인 ${adults}인`,
      title: "항공권 제외 1인 현지 총예산 리포트",
      highlightNumber: `1인 ${formatKrw(totalPerPersonKrw)}`,
      subline: `약 ${formatJpy(totalPerPersonJpy)} · ${adults}인 합계 ${formatKrw(totalGroupKrw)} (100엔=${rate100.toLocaleString("ko-KR")}원)`,
      rows: [
        {
          label: "숙소 (1인 분담)",
          value: `${formatKrw(stayPerPersonKrw)} (${nights}박)`,
        },
        {
          label: "식비·카페",
          value: `${formatKrw(foodPerPersonKrw)} (${FOOD_DAILY_JPY[activeState.foodTier].label.split(" ")[0]})`,
        },
        {
          label: "쇼핑 (사후환급 후)",
          value: `${formatKrw(shoppingPerPersonKrw)} (환급 -${formatKrw(basketSummary.netRefundKrw)})`,
        },
        {
          label: "교통·입장권 (최적)",
          value: `${formatKrw(transitPerPersonKrw)} · ${passResult.bestStrategy.title}`,
        },
        {
          label: "환율 민감도 (850~1,050원)",
          value: `${formatKrw(lowScenario.perPersonKrw)} ~ ${formatKrw(highScenario.perPersonKrw)}`,
        },
      ],
      footerNote:
        "2026.11 일본 신 사후환급제 및 최신 철도 요금 반영 · 항공권 제외 추정 경비",
      accent: "cobalt",
      fileName: `yenfit-budget-${activeCity}-${nights}n${activeState.days}d`,
    });
    if (ok) {
      setExportStatus("saved");
      setTimeout(() => setExportStatus("idle"), 2500);
    } else {
      setExportStatus("idle");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback prompt
      window.prompt("아래 링크를 복사해 카카오톡에 붙여넣으세요:", shareUrl);
    }
  };

  const handleSaveSharedToDevice = () => {
    if (!sharedPayload) return;
    replaceFullState(sharedPayload);
    setDismissedShared(true);
    setSavedCopy(true);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", "/budget/");
    }
    setTimeout(() => setSavedCopy(false), 3000);
  };

  const handleSwitchBudgetCity = (targetCity: SupportedCityId) => {
    if (localState.city === targetCity) return;
    const transit = getCityTransit(targetCity);
    const cfg = CITY_CONFIGS[targetCity];
    const preset = transit.presets[0];
    updateState({
      city: targetCity,
      days: preset?.days ?? 4,
      baseZoneId: preset?.baseZoneId ?? cfg.defaultBaseZoneId,
      airportMode: preset?.airportMode ?? cfg.defaultAirportMode,
      dayPlans: preset?.dayPlans ?? [],
      stayPerNightKrw: cfg.defaultStayPerNightKrw,
    });
  };

  const segments = [
    {
      label: "숙소 (1인 분담)",
      value: stayPerPersonKrw,
      color: "bg-blue-600",
    },
    {
      label: "식비·카페",
      value: foodPerPersonKrw,
      color: "bg-amber-500",
    },
    {
      label: "쇼핑 (사후환급 후)",
      value: shoppingPerPersonKrw,
      color: "bg-emerald-500",
    },
    {
      label: "교통·입장권 (최적)",
      value: transitPerPersonKrw,
      color: "bg-indigo-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* In-App Browser Helper Banner */}
      {inAppBrowser ? (
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2">
            <Smartphone
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div>
              <strong>
                {inAppBrowser === "kakao"
                  ? "카카오톡 인앱브라우저"
                  : inAppBrowser === "naver"
                    ? "네이버 인앱브라우저"
                    : "인앱브라우저"}
                에서 보고 있습니다.
              </strong>{" "}
              우측 하단/상단 메뉴에서{" "}
              <strong>&apos;Safari/Chrome으로 열기&apos;</strong>를 누르면 홈
              화면 저장과 예약 쿠키가 가장 안정적으로 유지됩니다.
            </div>
          </div>
        </div>
      ) : null}

      {/* Shared Link View Banner */}
      {isViewingShared ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-blue-300 bg-blue-50 p-4 sm:flex-row sm:items-center">
          <div className="text-xs text-blue-900">
            <div className="font-extrabold">
              공유받은 {cityConfig.shortNameKo} {nights}박{activeState.days}일
              여행 예산표를 보고 있습니다
            </div>
            <p className="mt-0.5">
              내 기기에 복사 저장하면 일정을 자유롭게 수정하고 체크리스트를
              관리할 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSharedToDevice}
            className="shrink-0 rounded-lg bg-blue-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
          >
            내 기기에 복사 저장
          </button>
        </div>
      ) : null}

      {savedCopy ? (
        <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          ✓ 공유받은 예산표를 내 기기에 저장했습니다! 이제 자유롭게 수정할 수
          있습니다.
        </div>
      ) : null}

      {/* Hero Total Budget Card (AD-FREE CONVERSION ZONE) */}
      <section className="rounded-2xl border-2 border-slate-900 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700">
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> 항공권
                제외 현지 경비 총합
              </span>
              {!isViewingShared ? (
                <div
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                  role="group"
                  aria-label="예산 도시 선택"
                >
                  {SUPPORTED_CITIES.map((cid) => {
                    const cfg = CITY_CONFIGS[cid];
                    const active = activeCity === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => handleSwitchBudgetCity(cid)}
                        aria-pressed={active}
                        className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                          active
                            ? "bg-blue-700 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {cfg.shortNameKo}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  {cityConfig.nameKo}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-2xl font-black text-slate-900 sm:text-3xl tabular-nums">
              1인 약 {formatKrw(totalPerPersonKrw)}
              <span className="ml-2 text-base font-bold text-slate-500">
                ({formatJpy(totalPerPersonJpy)})
              </span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {cityConfig.shortNameKo} {nights}박{activeState.days}일 · 성인{" "}
              {adults}인 전체 합계{" "}
              <strong className="text-slate-800 tabular-nums">
                {formatKrw(totalGroupKrw)}
              </strong>{" "}
              · 적용 환율 100엔 = {Math.round(fxToUse.jpyToKrw * 100)}원
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSaveCardPng()}
              disabled={exportStatus === "saving"}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-extrabold text-slate-800 shadow-2xs transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60"
            >
              {exportStatus === "saved" ? (
                <>
                  <Check
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>저장 완료</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {exportStatus === "saving" ? "생성 중..." : "이미지 저장"}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-blue-800 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>공유 링크 복사 완료!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>카톡·동행자에게 링크 공유</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Stacked Budget Bar */}
        <div className="mt-5">
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
            {segments.map((seg) => {
              const pct =
                totalPerPersonKrw > 0
                  ? Math.max(4, (seg.value / totalPerPersonKrw) * 100)
                  : 25;
              return (
                <div
                  key={seg.label}
                  className={seg.color}
                  style={{ width: `${pct}%` }}
                  title={`${seg.label}: ${formatKrw(seg.value)}`}
                />
              );
            })}
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {segments.map((seg) => (
              <div
                key={seg.label}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.color}`} />
                  <span>{seg.label}</span>
                </div>
                <div className="mt-1 text-base font-black text-slate-900 tabular-nums">
                  {formatKrw(seg.value)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Budget Controls */}
        {!isViewingShared ? (
          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                동행 인원 (숙소 분담 기준)
              </label>
              <div className="mt-2 flex gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateState({ adults: n })}
                    className={`flex-1 rounded-lg py-2 text-xs font-bold ${
                      localState.adults === n
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {n}명
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="budget-stay-per-night"
                className="block text-xs font-bold text-slate-700"
              >
                1박 숙소 객실 단가 (원)
              </label>
              <input
                id="budget-stay-per-night"
                type="number"
                step={10000}
                min={50000}
                max={1000000}
                value={localState.stayPerNightKrw}
                onChange={(e) =>
                  updateState({
                    stayPerNightKrw: Math.max(0, Number(e.target.value)),
                  })
                }
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                1일 식비 스타일 (1인)
              </label>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "budget", label: "가성비" },
                    { id: "standard", label: "표준" },
                    { id: "gourmet", label: "미식" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateState({ foodTier: f.id })}
                    className={`rounded-lg py-2 text-xs font-bold ${
                      localState.foodTier === f.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Self-Share Retention Tip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
          <span>
            💡 <strong>꿀팁:</strong> 회원가입 없이{" "}
            <strong>카카오톡 &apos;나에게 보내기&apos;</strong>에 이 링크를
            보내두면, 실제 숙소·패스 결제할 때 바로 이어서 진행할 수 있습니다.
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1 font-extrabold text-blue-700 hover:underline"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" /> URL 복사
          </button>
        </div>
      </section>

      {/* FX 3-Scenario Sensitivity Mini Card (All-weather positioning: Low / Today / High JPY) */}
      <section
        aria-label="환율 3시나리오별 1인 예산 비교"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700">
              <TrendingUp className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              환율 민감도 시뮬레이션 · 엔저/엔고 전천후 대비
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
              환율 변동 시 1인 총예산 변화 (항공권 제외)
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            현지 경비(숙소·식비·쇼핑·교통) 엔화 연동 기준
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {fxScenarios.map((sc) => {
            const isToday = sc.id === "today";
            const isLow = sc.id === "low";
            return (
              <div
                key={sc.id}
                className={`rounded-xl p-4 transition-colors ${
                  isToday
                    ? "border-2 border-blue-600 bg-blue-50/50 shadow-2xs"
                    : isLow
                      ? "border border-emerald-200 bg-emerald-50/40"
                      : "border border-rose-200 bg-rose-50/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-extrabold ${
                      isToday
                        ? "text-blue-800"
                        : isLow
                          ? "text-emerald-800"
                          : "text-rose-800"
                    }`}
                  >
                    {sc.label}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      isToday
                        ? "bg-blue-700 text-white"
                        : isLow
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {sc.badge}
                  </span>
                </div>

                <div className="mt-2.5 text-xl font-black text-slate-900 tabular-nums">
                  {formatKrw(sc.perPersonKrw)}
                </div>

                <div className="mt-1 flex items-center justify-between gap-2 text-xs tabular-nums">
                  {isToday ? (
                    <span className="font-bold text-blue-700">
                      현재 적용 기준값
                    </span>
                  ) : sc.diffPerPersonKrw === 0 ? (
                    <span className="font-bold text-slate-500">
                      오늘 기준과 동일
                    </span>
                  ) : (
                    <span
                      className={`font-extrabold ${
                        sc.diffPerPersonKrw < 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }`}
                    >
                      {sc.diffPerPersonKrw > 0 ? "+" : ""}
                      {formatKrw(sc.diffPerPersonKrw)} (
                      {sc.diffPct > 0 ? "+" : ""}
                      {sc.diffPct}%)
                    </span>
                  )}
                  {adults > 1 ? (
                    <span className="text-[11px] font-semibold text-slate-500">
                      {adults}인 {formatKrw(sc.groupKrw)}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          엔고(1,050원대) 구간에 진입할수록 불필요한 교통패스 거품 제거와
          2026.11 사후환급·트래블카드 수수료 절감 효과가 체감 경비를 크게
          방어해 줍니다.
        </p>
      </section>

      {/* Quick Detail Links back to each engine */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href={`/pass/${activeCity}/`}
          className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 transition-colors"
        >
          <div className="text-xs font-bold text-blue-700">
            {cityConfig.shortNameKo} 교통패스 판정
          </div>
          <div className="mt-1 text-sm font-extrabold text-slate-900">
            {passResult.bestStrategy.title}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            1인 {formatKrw(transitPerPersonKrw)} · 수정하기 →
          </div>
        </Link>
        <Link
          href={`/stay/${activeCity}/`}
          className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 transition-colors"
        >
          <div className="text-xs font-bold text-blue-700">
            {cityConfig.shortNameKo} 숙소 예산
          </div>
          <div className="mt-1 text-sm font-extrabold text-slate-900">
            {nights}박 × {formatKrw(activeState.stayPerNightKrw)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            1인 {formatKrw(stayPerPersonKrw)} · 실시간 호텔 비교 →
          </div>
        </Link>
        <Link
          href="/shopping/"
          className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 transition-colors"
        >
          <div className="text-xs font-bold text-emerald-700">
            쇼핑 · 2026 사후환급
          </div>
          <div className="mt-1 text-sm font-extrabold text-slate-900">
            {basketSummary.totalQty}개 담김 (환급 -
            {formatKrw(basketSummary.netRefundKrw)})
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            실부담 {formatKrw(shoppingPerPersonKrw)} · 바구니 편집 →
          </div>
        </Link>
      </div>

      {/* D-Day Booking Timing Timeline (CRO & Cookie Refresh Core — AD-FREE ZONE) */}
      <section
        aria-label="D-Day 예약 타이밍 타임라인"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              D-Day 예약 타이밍 타임라인
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
              {cityConfig.shortNameKo} {nights}박{activeState.days}일 · 놓치면
              손해 보는 시기별 예약 순서
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              이 예산표를 카카오톡 나에게 보내기로 저장해 두고, D-30 · D-14 ·
              D-3 시점마다 다시 열어 순서대로 예약하세요.
            </p>
          </div>
        </div>

        <ol className="relative mt-5 space-y-4 border-l-2 border-blue-100 pl-5">
          {/* D-30: Stay Lock-in (Trip.com 30-day cookie) */}
          <li className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span
              className="absolute -left-[29px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-blue-700 shadow-xs"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-700 px-2 py-0.5 text-xs font-black text-white tabular-nums">
                D-30
              </span>
              <h3 className="text-sm font-extrabold text-slate-900">
                숙소 선점 ({cityConfig.shortNameKo} · {baseZoneLabel})
              </h3>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                무료취소 객실 선점 권장
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              인기 역세권 호텔은 출발 3~4주 전부터 가격 급등 및 만실이
              시작됩니다. 먼저 무료취소 객실을 확보해 두고 일정 확정 시 최종
              결제하세요.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AffiliateCard
                refId={tripStayAffiliateId}
                source={`budget_timeline_${activeCity}_d30_stay`}
                variant="compact"
              />
              <Link
                href={`/stay/${activeCity}/`}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700"
              >
                <span>동선 숙소 TOP 4 비교</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </li>

          {/* D-14: Pass / Express / Major Theme Park */}
          <li className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span
              className="absolute -left-[29px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-orange-600 shadow-xs"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-orange-600 px-2 py-0.5 text-xs font-black text-white tabular-nums">
                D-14
              </span>
              <h3 className="text-sm font-extrabold text-slate-900">
                패스·특급·주요 테마파크 입장권 예매
              </h3>
              <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                추천: {passResult.bestStrategy.title}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              내 일정 판정 최적 교통권과 {cityConfig.shortNameKo} 인기
              테마파크·전망대·일일투어 슬롯은 2주 전 사전 QR 예매 시 현장
              대기·매진 리스크를 없앨 수 있습니다.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {d14AffiliateIds.map((refId) => (
                <AffiliateCard
                  key={refId}
                  refId={refId}
                  source={`budget_timeline_${activeCity}_d14_${refId}`}
                  variant="compact"
                />
              ))}
            </div>
          </li>

          {/* D-3: Tailored eSIM + Coupang Travel Gear */}
          <li className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span
              className="absolute -left-[29px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-600 shadow-xs"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-black text-white tabular-nums">
                D-3
              </span>
              <h3 className="text-sm font-extrabold text-slate-900">
                통신(eSIM) 개통 준비 & 필수 준비물
              </h3>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                {esimRec.badge}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-bold text-slate-800">
              {esimRec.headline}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              {esimRec.description} 출국 3일 전까지 110V 어댑터·기내 반입
              보조배터리·압축 파우치도 로켓배송으로 점검하세요.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AffiliateCard
                refId="airalo-japan-esim"
                source={`budget_timeline_${activeCity}_d3_esim_${esimRec.dataTier}`}
                customLabel={esimRec.ctaLabel}
                variant="compact"
              />
              <AffiliateCard
                refId="coupang-travel-adapter"
                source={`budget_timeline_${activeCity}_d3_adapter`}
                variant="compact"
              />
              <AffiliateCard
                refId="coupang-powerbank"
                source={`budget_timeline_${activeCity}_d3_powerbank`}
                variant="compact"
              />
            </div>
          </li>

          {/* Departure Day: Airport 2026 Post-Departure Refund */}
          <li className="relative rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <span
              className="absolute -left-[29px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-amber-600 shadow-xs"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-xs font-black text-white">
                <PlaneTakeoff className="h-3 w-3" aria-hidden="true" />
                출국 당일
              </span>
              <h3 className="text-sm font-extrabold text-slate-900">
                공항 2026.11 신(新) 사후환급 반출 확인
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              면세품(동일 매장 세전 5,000엔+)은 위탁수하물을 부치기 전에 공항
              세관 키오스크에서 여권 스캔으로 반출 승인을 받아야 소비세가
              정상 환급됩니다.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href="/tax-free-2026/"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-slate-800"
              >
                <span>2026.11 공항 사후환급 절차 확인하기</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/shopping/"
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-50"
              >
                <span>내 쇼핑 바구니 환급액 확인</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </li>
        </ol>
      </section>

      {/* Interactive Departure Checklist with High-Conversion Affiliates */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              출국 전 필수 준비물 체크리스트
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isViewingShared
                ? "공유 보기 모드입니다. 상단 '내 기기에 복사 저장'을 누르면 체크할 수 있습니다."
                : "체크 상태가 브라우저와 공유 링크에 자동 저장됩니다."}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-700 tabular-nums">
            {activeState.checkedItems.length} / {DEPARTURE_CHECKLIST.length}{" "}
            완료
          </span>
        </div>

        <ul className="mt-4 space-y-2.5">
          {DEPARTURE_CHECKLIST.map((item) => {
            const checked = activeState.checkedItems.includes(item.id);
            const title =
              item.id === "express"
                ? cityConfig.checklistExpressTitle
                : item.title;
            const dynamicAffiliateId =
              item.id === "express"
                ? (passResult.bestStrategy.affiliateIds[0] ??
                  cityConfig.checklistExpressFallbackAffiliateId)
                : item.affiliateRefId;
            return (
              <li
                key={item.id}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                  checked
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <button
                  type="button"
                  disabled={isViewingShared}
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`flex items-start gap-2.5 text-left ${
                    isViewingShared ? "cursor-not-allowed opacity-75" : ""
                  }`}
                >
                  {checked ? (
                    <CheckSquare
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div
                      className={`text-sm font-bold ${
                        checked
                          ? "text-slate-400 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {title}
                    </div>
                    <div className="text-xs text-slate-500">{item.desc}</div>
                  </div>
                </button>

                {dynamicAffiliateId ? (
                  <div className="shrink-0 pl-6 sm:pl-0">
                    <AffiliateCard
                      refId={dynamicAffiliateId}
                      source={`budget_checklist_${activeCity}_${item.id}`}
                      variant="compact"
                    />
                  </div>
                ) : item.id === "vjw" ? (
                  <a
                    href="https://services.digital.go.jp/ko/visit-japan-web/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    공식 사이트{" "}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
