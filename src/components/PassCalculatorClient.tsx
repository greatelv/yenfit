"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  Sparkles,
  TrainFront,
} from "lucide-react";
import {
  formatJpy,
  formatKrw,
  getCityConfig,
  getCityTransit,
  type SupportedCityId,
} from "@/lib/data";
import { calculateCityPassRoi, type DayPlanInput } from "@/lib/pass-engine";
import { exportSummaryCardPng } from "@/lib/card-export";
import { useYenFit } from "./YenFitProvider";
import { FxControlBar } from "./FxControlBar";
import { AffiliateCard } from "./AffiliateCta";
import { CitySwitcher } from "./CitySwitcher";

interface PassCalculatorClientProps {
  cityId?: SupportedCityId;
}

export function PassCalculatorClient({
  cityId = "osaka",
}: PassCalculatorClientProps) {
  const { effectiveFx, state, updateState } = useYenFit();
  const [activeDay, setActiveDay] = useState(1);
  const [showLedger, setShowLedger] = useState(false);
  const [exportStatus, setExportStatus] = useState<"idle" | "saving" | "saved">(
    "idle"
  );

  const transit = useMemo(() => getCityTransit(cityId), [cityId]);
  const config = useMemo(() => getCityConfig(cityId), [cityId]);

  const selectableSpots = useMemo(() => {
    const airportSet = new Set(config.airportZoneIds);
    return transit.zones.filter((z) => !airportSet.has(z.id));
  }, [transit, config]);

  const zoneNameMap = useMemo(
    () => new Map(transit.zones.map((z) => [z.id, z.nameShort])),
    [transit]
  );

  const defaultPreset = transit.presets[0];
  const isCitySynced = state.city === cityId;

  const activeDays = isCitySynced ? state.days : defaultPreset.days;
  const activeBaseZoneId =
    isCitySynced && zoneNameMap.has(state.baseZoneId)
      ? state.baseZoneId
      : defaultPreset.baseZoneId;
  const activeAirportMode =
    isCitySynced &&
    config.airportOptions.some((o) => o.id === state.airportMode)
      ? state.airportMode
      : defaultPreset.airportMode;

  const normalizedDayPlans: DayPlanInput[] = useMemo(() => {
    const sourcePlans = isCitySynced ? state.dayPlans : defaultPreset.dayPlans;
    const arr: DayPlanInput[] = [];
    for (let d = 1; d <= activeDays; d++) {
      const existing = sourcePlans.find((p) => p.day === d);
      arr.push(
        existing ?? {
          day: d,
          label: `${d}일차`,
          spots: [activeBaseZoneId],
          attractions: [],
        }
      );
    }
    return arr;
  }, [
    isCitySynced,
    state.dayPlans,
    defaultPreset.dayPlans,
    activeDays,
    activeBaseZoneId,
  ]);

  const result = useMemo(
    () =>
      calculateCityPassRoi(cityId, {
        days: activeDays,
        baseZoneId: activeBaseZoneId,
        airportMode: activeAirportMode,
        dayPlans: normalizedDayPlans,
        jpyToKrw: effectiveFx.jpyToKrw,
      }),
    [
      cityId,
      activeDays,
      activeBaseZoneId,
      activeAirportMode,
      normalizedDayPlans,
      effectiveFx.jpyToKrw,
    ]
  );

  const commitCityUpdate = (patch: {
    days?: number;
    baseZoneId?: string;
    airportMode?: string;
    dayPlans?: DayPlanInput[];
  }) => {
    updateState((prev) => ({
      ...prev,
      city: cityId,
      days: patch.days ?? activeDays,
      baseZoneId: patch.baseZoneId ?? activeBaseZoneId,
      airportMode: patch.airportMode ?? activeAirportMode,
      dayPlans: patch.dayPlans ?? normalizedDayPlans,
      stayPerNightKrw:
        prev.city === cityId
          ? prev.stayPerNightKrw
          : config.defaultStayPerNightKrw,
    }));
  };

  const applyPreset = (presetId: string) => {
    const preset = transit.presets.find((p) => p.id === presetId);
    if (!preset) return;
    commitCityUpdate({
      days: preset.days,
      baseZoneId: preset.baseZoneId,
      airportMode: preset.airportMode,
      dayPlans: preset.dayPlans,
    });
    setActiveDay(1);
  };

  const setDays = (days: number) => {
    const nextPlans: DayPlanInput[] = [];
    for (let d = 1; d <= days; d++) {
      const found = normalizedDayPlans.find((p) => p.day === d);
      nextPlans.push(
        found ?? {
          day: d,
          label: `${d}일차`,
          spots: [activeBaseZoneId],
          attractions: [],
        }
      );
    }
    commitCityUpdate({ days, dayPlans: nextPlans });
    if (activeDay > days) setActiveDay(days);
  };

  const toggleSpotOnDay = (day: number, spotId: string) => {
    const nextPlans = normalizedDayPlans.map((p) => {
      if (p.day !== day) return p;
      const exists = p.spots.includes(spotId);
      return {
        ...p,
        spots: exists
          ? p.spots.filter((s) => s !== spotId)
          : [...p.spots, spotId],
      };
    });
    commitCityUpdate({ dayPlans: nextPlans });
  };

  const toggleAttractionOnDay = (day: number, attrId: string) => {
    const nextPlans = normalizedDayPlans.map((p) => {
      if (p.day !== day) return p;
      const exists = p.attractions.includes(attrId);
      // Auto-add the attraction's zone if not already on that day
      const attr = transit.attractions.find((a) => a.id === attrId);
      let spots = p.spots;
      if (!exists && attr && !spots.includes(attr.zoneId)) {
        spots = [...spots, attr.zoneId];
      }
      return {
        ...p,
        spots,
        attractions: exists
          ? p.attractions.filter((a) => a !== attrId)
          : [...p.attractions, attrId],
      };
    });
    commitCityUpdate({ dayPlans: nextPlans });
  };

  const currentDayPlan =
    normalizedDayPlans.find((p) => p.day === activeDay) ??
    normalizedDayPlans[0];

  const maxTotalJpy = Math.max(
    ...result.allStrategies.map((s) => s.totalJpy),
    1
  );

  const handleSaveCardPng = async () => {
    if (exportStatus === "saving") return;
    setExportStatus("saving");
    const rate100 = Math.round(effectiveFx.jpyToKrw * 100);
    const baseZoneLabel = zoneNameMap.get(activeBaseZoneId) ?? activeBaseZoneId;
    const ok = await exportSummaryCardPng({
      badge: `${config.nameKo} 교통패스 본전 판정`,
      title: result.verdictHeadline,
      highlightNumber: formatKrw(result.bestStrategy.totalKrw),
      subline:
        result.savingsVsBaselineKrw > 0
          ? `1인 최적 총액 (${formatJpy(result.bestStrategy.totalJpy)}) · 정가 대비 ${formatKrw(result.savingsVsBaselineKrw)} 절약`
          : `1인 최적 총액 (${formatJpy(result.bestStrategy.totalJpy)}) · 단품 최저가 판정`,
      rows: [
        { label: "추천 조합", value: result.bestStrategy.title },
        {
          label: "여행 일정",
          value: `${config.shortNameKo} ${activeDays - 1}박${activeDays}일 · ${baseZoneLabel}`,
        },
        {
          label: `${config.icCardName} 정가 기준`,
          value: `${formatKrw(result.baselineIcoca.totalKrw)} (${formatJpy(result.baselineIcoca.totalJpy)})`,
        },
        {
          label: result.benchmarkPassComparison
            ? `${result.benchmarkPassComparison.passName} 비교`
            : "대표 패스 비교",
          value: result.benchmarkPassComparison
            ? result.benchmarkPassComparison.diffVsBestJpy > 0
              ? `+${formatKrw(result.benchmarkPassComparison.diffVsBestJpy * effectiveFx.jpyToKrw)} 손해`
              : "최적 후보 포함"
            : "단품 최저가",
        },
        {
          label: "적용 환율",
          value: `100엔 = ${rate100.toLocaleString("ko-KR")}원`,
        },
      ],
      footerNote: result.verdictSubtext,
      accent: result.verdictType === "pass_wins" ? "emerald" : "cobalt",
      fileName: `yenfit-pass-${cityId}-${activeDays}d`,
    });
    if (ok) {
      setExportStatus("saved");
      setTimeout(() => setExportStatus("idle"), 2500);
    } else {
      setExportStatus("idle");
    }
  };

  return (
    <div className="space-y-6">
      <CitySwitcher currentCity={cityId} section="pass" />

      <FxControlBar />

      {/* 1. One-Click Presets */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> STEP 1 · 1클릭
              인기 코스 ({config.shortNameKo})
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
              비슷한 일정을 먼저 누르면 20초 만에 계산됩니다
            </h2>
          </div>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {transit.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-all hover:border-blue-400 hover:bg-blue-50/50"
            >
              <div className="text-xs font-extrabold text-slate-900">
                {preset.title}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {preset.subtitle}
              </div>
            </button>
          ))}
        </div>

        {/* Basic Trip Config */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold text-slate-700">
              여행 일수
            </label>
            <div className="mt-2 flex gap-1.5">
              {[2, 3, 4, 5, 6].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                    activeDays === d
                      ? "bg-blue-700 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {d - 1}박{d}일
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-slate-700">
              숙소 권역
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {config.baseZoneOptions.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => commitCityUpdate({ baseZoneId: z.id })}
                  className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                    activeBaseZoneId === z.id
                      ? "bg-blue-700 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <label className="block text-xs font-bold text-slate-700">
              공항 ↔ 시내 이동 수단
            </label>
            <div
              className={`mt-2 grid gap-1.5 ${
                config.airportOptions.length <= 3
                  ? "grid-cols-3"
                  : "grid-cols-2 sm:grid-cols-3"
              }`}
            >
              {config.airportOptions.map((m) => {
                const active = activeAirportMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => commitCityUpdate({ airportMode: m.id })}
                    className={`rounded-lg px-2 py-1.5 text-left transition-colors ${
                      active
                        ? "bg-blue-700 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">
                      {m.label}
                    </div>
                    <div
                      className={`mt-0.5 text-[10px] leading-tight ${
                        active ? "text-blue-100" : "text-slate-500"
                      }`}
                    >
                      {m.shortHint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Day-by-Day Interactive Editor */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
          STEP 2 · 일차별 방문지 & 유료 관광지
        </span>
        <p className="mt-1 text-xs text-slate-500">
          연속 2~3일권 패스 본전을 정확히 판정하기 위해 일차별로 방문할 곳을
          눌러주세요.
        </p>

        {/* Day Tabs */}
        <div className="mt-3 flex flex-wrap gap-2">
          {normalizedDayPlans.map((plan) => {
            const bd = result.dayBreakdowns.find((b) => b.day === plan.day);
            const active = activeDay === plan.day;
            return (
              <button
                key={plan.day}
                type="button"
                onClick={() => setActiveDay(plan.day)}
                className={`rounded-xl border px-3.5 py-2 text-left transition-all ${
                  active
                    ? "border-blue-600 bg-blue-50 ring-2 ring-blue-100"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-extrabold ${
                      active ? "text-blue-700" : "text-slate-900"
                    }`}
                  >
                    Day {plan.day}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {formatJpy(
                      (bd?.transitJpy ?? 0) + (bd?.attractionsJpy ?? 0)
                    )}
                  </span>
                </div>
                <div className="mt-0.5 max-w-[140px] truncate text-[11px] text-slate-500">
                  {plan.spots.length > 0
                    ? plan.spots
                        .map((s) => zoneNameMap.get(s) ?? s)
                        .join(" · ")
                    : "숙소 인근"}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Day Spot Picker */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="text-xs font-bold text-slate-800">
            Day {currentDayPlan.day} 방문 지역 선택
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {selectableSpots.map((zone) => {
              const selected = currentDayPlan.spots.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => toggleSpotOnDay(currentDayPlan.day, zone.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                    selected
                      ? "bg-blue-700 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                  }`}
                >
                  {selected ? "✓ " : "+ "}
                  {zone.nameShort}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-slate-200/70 pt-3.5">
            <div className="text-xs font-bold text-slate-800">
              Day {currentDayPlan.day} {config.passAttractionHint}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {transit.attractions.map((attr) => {
                const selected = currentDayPlan.attractions.includes(attr.id);
                return (
                  <button
                    key={attr.id}
                    type="button"
                    onClick={() =>
                      toggleAttractionOnDay(currentDayPlan.day, attr.id)
                    }
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      selected
                        ? attr.includedInAmazingPass
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {attr.nameKo} ({formatJpy(attr.regularPriceJpy)})
                    {attr.includedInAmazingPass ? (
                      <span
                        className={`ml-1 text-[10px] ${
                          selected ? "text-emerald-100" : "text-emerald-600"
                        }`}
                      >
                        주유무료
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Verdict Hero Result Card (STRICTLY NO ADSENSE ZONE) */}
      <section
        aria-label="교통패스 본전 판정 결과"
        className={`rounded-2xl border-2 p-5 sm:p-6 shadow-sm ${
          result.verdictType === "pass_wins"
            ? "border-emerald-500 bg-emerald-50/40"
            : "border-blue-600 bg-blue-50/40"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-white ${
                result.verdictType === "pass_wins"
                  ? "bg-emerald-600"
                  : "bg-blue-700"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {result.verdictType === "pass_wins"
                ? "패스 구매 이득 판정"
                : "패스 비추천 · 단품 승리"}
            </span>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              2026 최신 요금 기준 · 100엔 ={" "}
              {Math.round(effectiveFx.jpyToKrw * 100)}원
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveCardPng()}
            disabled={exportStatus === "saving"}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-800 shadow-2xs transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60"
          >
            {exportStatus === "saved" ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                <span>이미지 저장 완료</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {exportStatus === "saving" ? "생성 중..." : "이미지 저장"}
                </span>
              </>
            )}
          </button>
        </div>

        <h2 className="mt-3 text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
          {result.verdictHeadline}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
          {result.verdictSubtext}
        </p>

        {/* Key Numbers Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">
              최적 조합 총비용 (교통+입장권)
            </div>
            <div className="mt-1 text-xl font-black text-blue-700 tabular-nums">
              {formatKrw(result.bestStrategy.totalKrw)}
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              {formatJpy(result.bestStrategy.totalJpy)} (1인 기준)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">
              현장 정가 {config.icCardName} 기준 대비
            </div>
            <div className="mt-1 text-xl font-black text-emerald-600 tabular-nums">
              {result.savingsVsBaselineKrw > 0
                ? `-${formatKrw(result.savingsVsBaselineKrw)}`
                : "동일 (최저가)"}
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              정가 합계 {formatKrw(result.baselineIcoca.totalKrw)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">
              {result.benchmarkPassComparison
                ? `${result.benchmarkPassComparison.passName} 비교`
                : "대표 시내 패스 비교"}
            </div>
            <div
              className={`mt-1 text-xl font-black tabular-nums ${
                result.benchmarkPassComparison &&
                result.benchmarkPassComparison.diffVsBestJpy > 0
                  ? "text-rose-600"
                  : "text-emerald-600"
              }`}
            >
              {result.benchmarkPassComparison
                ? result.benchmarkPassComparison.diffVsBestJpy > 0
                  ? `+${formatKrw(
                      result.benchmarkPassComparison.diffVsBestJpy *
                        effectiveFx.jpyToKrw
                    )} 손해`
                  : "최적 후보 포함"
                : "—"}
            </div>
            <div className="text-xs text-slate-500">
              {result.benchmarkPassComparison?.note ?? "일차별 본전 자동 비교"}
            </div>
          </div>
        </div>

        {/* Reorder Optimization Tip */}
        {result.reorderTip ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Lightbulb
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div>
              <strong className="font-extrabold">일정 순서 최적화 팁:</strong>{" "}
              {result.reorderTip}
            </div>
          </div>
        ) : null}

        {/* Strategy Comparison Bar Chart */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            패스 조합별 총비용 비교 (낮을수록 유리)
          </h3>
          <div className="mt-3 space-y-3">
            {result.allStrategies.map((strat, idx) => {
              const pct = Math.max(
                18,
                Math.round((strat.totalJpy / maxTotalJpy) * 100)
              );
              const isBest = idx === 0;
              return (
                <div key={strat.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      {isBest ? (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          최저가 1위
                        </span>
                      ) : null}
                      <span>{strat.title}</span>
                    </div>
                    <div className="font-extrabold tabular-nums text-slate-900">
                      {formatKrw(strat.totalKrw)}{" "}
                      <span className="text-[11px] font-normal text-slate-500">
                        ({formatJpy(strat.totalJpy)})
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {strat.subtitle}
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isBest ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {strat.caveat && isBest ? (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                      <AlertTriangle
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      {strat.caveat}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Execution Affiliate CTA Grid (No AdSense!) */}
        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <TrainFront
              className="h-4 w-4 text-blue-700"
              aria-hidden="true"
            />
            이 일정에 딱 맞는 사전 예매 체크 (불필요한 패스 제외)
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.recommendedAffiliateIds.map((affId) => (
              <AffiliateCard
                key={affId}
                refId={affId}
                source={`pass_calculator_${cityId}_verdict`}
              />
            ))}
          </div>
        </div>

        {/* Seamless Bridge to Engine 2 (Stay Matcher) */}
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl bg-slate-900 p-4 text-white sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-bold text-blue-300">
              다음 단계 · 내 동선 자동 연동됨
            </div>
            <div className="mt-0.5 text-sm font-extrabold">
              방금 짠 {config.shortNameKo} 동선으로 이동시간을 가장 아끼는 숙소
              권역 찾기
            </div>
          </div>
          <Link
            href={`/stay/${cityId}/`}
            onClick={() => {
              if (!isCitySynced) commitCityUpdate({});
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-slate-900 hover:bg-blue-50 transition-colors"
          >
            <span>동선 숙소 매칭하기</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Expandable Day-by-Day Breakdown Ledger */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          onClick={() => setShowLedger((v) => !v)}
          aria-expanded={showLedger}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-slate-800"
        >
          <span>{config.passLedgerLabel}</span>
          {showLedger ? (
            <ChevronUp
              className="h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
          )}
        </button>

        {showLedger ? (
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
            {result.dayBreakdowns.map((bd) => (
              <div
                key={bd.day}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                  <span>
                    Day {bd.day} · {bd.label}
                  </span>
                  <span className="tabular-nums text-blue-700">
                    교통 {formatJpy(bd.transitJpy)}
                    {bd.attractionsJpy > 0
                      ? ` + 입장권 ${formatJpy(bd.attractionsJpy)}`
                      : ""}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  {bd.legs.map((leg, i) => (
                    <li
                      key={`${bd.day}-${i}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>
                        {zoneNameMap.get(leg.from) ?? leg.from} →{" "}
                        {zoneNameMap.get(leg.to) ?? leg.to}{" "}
                        <span className="text-[11px] text-slate-400">
                          ({leg.minutes}분 · {leg.note ?? leg.network})
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatJpy(leg.fareJpy)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
