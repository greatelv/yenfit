"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Sparkles,
  TrainFront,
} from "lucide-react";
import {
  buildHotelDeepLink,
  formatKrw,
  getCityConfig,
  getCityTransit,
  type SupportedCityId,
} from "@/lib/data";
import { matchCityStayZones, type StayMatchInput } from "@/lib/stay-engine";
import { trackAffiliateClick } from "@/lib/share-state";
import { useYenFit } from "./YenFitProvider";
import { CitySwitcher } from "./CitySwitcher";

interface StayMatcherClientProps {
  cityId?: SupportedCityId;
}

function getDefaultCheckInOut(days: number) {
  const start = new Date();
  start.setDate(start.getDate() + 21);
  const end = new Date(start);
  end.setDate(start.getDate() + Math.max(1, days - 1));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { checkIn: fmt(start), checkOut: fmt(end) };
}

export function StayMatcherClient({
  cityId = "osaka",
}: StayMatcherClientProps) {
  const { state, hydrated, updateState } = useYenFit();

  const transit = useMemo(() => getCityTransit(cityId), [cityId]);
  const config = useMemo(() => getCityConfig(cityId), [cityId]);

  const spotChips = useMemo(() => {
    const airportSet = new Set(config.airportZoneIds);
    return transit.zones.filter((z) => !airportSet.has(z.id) && z.popular);
  }, [transit, config]);

  const validZoneIds = useMemo(
    () => new Set(transit.zones.map((z) => z.id)),
    [transit]
  );

  // Extract unique spots from Engine 1 if matching city; otherwise use city default spots
  const initialSpots = useMemo(() => {
    if (state.city !== cityId) return config.defaultStaySpots;
    const airportSet = new Set(config.airportZoneIds);
    const set = new Set<string>();
    for (const p of state.dayPlans) {
      for (const s of p.spots) {
        if (!airportSet.has(s) && validZoneIds.has(s)) {
          set.add(s);
        }
      }
    }
    return set.size > 0 ? Array.from(set) : config.defaultStaySpots;
  }, [state.city, state.dayPlans, cityId, config, validZoneIds]);

  const [customSpots, setCustomSpots] = useState<string[] | null>(null);
  const selectedSpots = customSpots ?? initialSpots;

  const [companion, setCompanion] =
    useState<StayMatchInput["companion"]>("couple");
  const [budgetTier, setBudgetTier] =
    useState<StayMatchInput["budgetTier"]>("mid");
  const [priority, setPriority] =
    useState<StayMatchInput["priority"]>("airport");
  const [selectedZoneTab, setSelectedZoneTab] = useState<string | null>(null);
  const [appliedHotelId, setAppliedHotelId] = useState<string | null>(null);

  // Derive default checkIn/checkOut only after hydration (zero hydration mismatch & zero effect setState)
  const [customCheckIn, setCustomCheckIn] = useState<string | null>(null);
  const [customCheckOut, setCustomCheckOut] = useState<string | null>(null);

  const clientDefaults = useMemo(
    () =>
      hydrated
        ? getDefaultCheckInOut(state.days)
        : { checkIn: "", checkOut: "" },
    [hydrated, state.days]
  );
  const checkIn = customCheckIn ?? clientDefaults.checkIn;
  const checkOut = customCheckOut ?? clientDefaults.checkOut;

  const handleCheckInChange = (nextCheckIn: string) => {
    setCustomCheckIn(nextCheckIn);
    if (nextCheckIn && (!checkOut || checkOut <= nextCheckIn)) {
      const d = new Date(nextCheckIn);
      d.setDate(d.getDate() + Math.max(1, state.days - 1));
      setCustomCheckOut(d.toISOString().slice(0, 10));
    }
  };

  const matchResult = useMemo(
    () =>
      matchCityStayZones(cityId, {
        selectedSpots,
        companion,
        budgetTier,
        priority,
      }),
    [cityId, selectedSpots, companion, budgetTier, priority]
  );

  const activeRankedZone =
    matchResult.allRanked.find((r) => r.profile.id === selectedZoneTab) ??
    matchResult.topZone;

  const toggleSpot = (id: string) => {
    const curr = selectedSpots;
    const next = curr.includes(id)
      ? curr.filter((s) => s !== id)
      : [...curr, id];
    setCustomSpots(next);
  };

  const applyHotelToBudget = (
    hotelId: string,
    zoneId: string,
    midPriceKrw: number
  ) => {
    const defaultPreset = transit.presets[0];
    updateState((prev) => {
      if (prev.city === cityId) {
        return {
          ...prev,
          baseZoneId: zoneId,
          stayPerNightKrw: midPriceKrw,
        };
      }
      return {
        ...prev,
        city: cityId,
        days: defaultPreset.days,
        baseZoneId: zoneId,
        airportMode: defaultPreset.airportMode,
        dayPlans: defaultPreset.dayPlans,
        stayPerNightKrw: midPriceKrw,
      };
    });
    setAppliedHotelId(hotelId);
  };

  return (
    <div className="space-y-6">
      <CitySwitcher currentCity={cityId} section="stay" />

      {/* Input Config Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
          <Sparkles className="h-3 w-3" aria-hidden="true" />{" "}
          {config.shortNameKo} 내 동선 기반 자동 매칭
        </span>
        <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
          여행 스타일과 방문지를 고르면 최적의 {config.shortNameKo} 숙소 권역을
          계산합니다
        </h2>

        {/* Spots inherited from Engine 1 */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>
              방문 예정 스팟 (
              {state.city === cityId
                ? "교통패스 계산기 일정 자동 연동"
                : `${config.shortNameKo} 추천 코스 기본 선택`}
              )
            </span>
            {customSpots ? (
              <button
                type="button"
                onClick={() => setCustomSpots(null)}
                className="text-[11px] font-semibold text-blue-700 hover:underline"
              >
                기본 일정으로 복원
              </button>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {spotChips.map((spot) => {
              const active = selectedSpots.includes(spot.id);
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => toggleSpot(spot.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-blue-700 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300"
                  }`}
                >
                  {active ? "✓ " : "+ "}
                  {spot.nameShort}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferences */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-slate-700">
              동행 유형
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "solo", label: "혼자 여행" },
                  { id: "couple", label: "커플·친구" },
                  { id: "parents", label: "부모님 동반" },
                  { id: "kids", label: "아이 동반" },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCompanion(c.id)}
                  className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                    companion === c.id
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              1박 희망 예산 (2인 기준)
            </label>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "budget", label: "가성비" },
                  { id: "mid", label: "스탠다드" },
                  { id: "premium", label: "프리미엄" },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetTier(b.id)}
                  className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                    budgetTier === b.id
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              가장 중요한 조건
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "airport", label: "공항 직통" },
                  { id: "nightlife", label: "야간 쇼핑·먹방" },
                  { id: "quiet", label: "조용함·치안" },
                  { id: "onsen", label: "대욕장·온천" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                    priority === p.id
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Date prefill bar for deep links */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs">
          <span className="flex items-center gap-1.5 font-bold text-slate-700">
            <Calendar
              className="h-3.5 w-3.5 text-blue-700"
              aria-hidden="true"
            />
            일정 프리필 (예약 링크 자동 입력):
          </span>
          <label className="flex items-center gap-1.5 text-slate-600">
            <span>체크인</span>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
            />
          </label>
          <label className="flex items-center gap-1.5 text-slate-600">
            <span>체크아웃</span>
            <input
              type="date"
              value={checkOut}
              min={checkIn || undefined}
              onChange={(e) => setCustomCheckOut(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
            />
          </label>
          <label className="flex items-center gap-1.5 text-slate-600">
            <span>인원</span>
            <select
              value={state.adults}
              onChange={(e) => updateState({ adults: Number(e.target.value) })}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  성인 {n}명
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Top Match Result + Zone Selector Tabs (AD-FREE CONVERSION ZONE) */}
      <section className="rounded-2xl border-2 border-blue-600 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-700 px-3 py-1 text-xs font-extrabold text-white">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              동선 매칭 1순위 권역
            </span>
            <h2 className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
              {matchResult.topZone.profile.nameKo}
              <span className="ml-2 text-base font-bold text-blue-700 tabular-nums">
                ({matchResult.topZone.score}점)
              </span>
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {matchResult.topZone.profile.tagline}
            </p>
          </div>
          {matchResult.timeSavedVsBenchmarkMin > 0 ? (
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
              {matchResult.benchmarkZoneName} 숙소 대비 하루 왕복 약{" "}
              {matchResult.timeSavedVsBenchmarkMin}분 절약!
            </div>
          ) : null}
        </div>

        {/* All 4 Zone Comparison Tabs */}
        <div className="mt-5 grid gap-2 sm:grid-cols-4">
          {matchResult.allRanked.map((ranked, idx) => {
            const active = activeRankedZone.profile.id === ranked.profile.id;
            return (
              <button
                key={ranked.profile.id}
                type="button"
                onClick={() => setSelectedZoneTab(ranked.profile.id)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-100"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                      idx === 0
                        ? "bg-blue-700 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {idx + 1}순위
                  </span>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {ranked.score}점
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold text-slate-900">
                  {ranked.profile.nameKo.split("·")[0]}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {ranked.profile.hanedaMinutes
                    ? `나리타 ${ranked.profile.airportMinutes}분 · 하네다 ${ranked.profile.hanedaMinutes}분`
                    : `공항 ${ranked.profile.airportMinutes}분`}{" "}
                  · 평균 {ranked.avgTransitMin}분
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Zone Details */}
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="text-xs font-extrabold text-slate-800">
                이 권역을 추천하는 이유
              </div>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {activeRankedZone.matchReasons.map((r) => (
                  <li key={r} className="flex items-start gap-1.5">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-start gap-1.5">
                <TrainFront
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>
                  <strong>공항 노선:</strong>{" "}
                  {activeRankedZone.profile.airportRoute}
                </span>
              </div>
              {activeRankedZone.profile.hanedaRoute ? (
                <div className="flex items-start gap-1.5">
                  <TrainFront
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>하네다 접근:</strong>{" "}
                    {activeRankedZone.profile.hanedaRoute}
                  </span>
                </div>
              ) : null}
              <div className="flex items-start gap-1.5">
                <Clock
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>
                  <strong>돈키호테 접근:</strong>{" "}
                  {activeRankedZone.profile.donkiNearby}
                </span>
              </div>
              <div className="pt-1">
                <Link
                  href={`/stay/${cityId}/${activeRankedZone.profile.slug}/`}
                  className="font-bold text-blue-700 hover:underline"
                >
                  {activeRankedZone.profile.nameKo} 심층 가이드 보기 →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Curated Hotels Grid (Primary Trip.com 30d + Secondary Agoda 1d) */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <Building2
                className="h-4 w-4 text-blue-700"
                aria-hidden="true"
              />
              {activeRankedZone.profile.nameKo} 검증 큐레이션 호텔 TOP 4
            </h3>
            <span className="text-[11px] text-slate-500">
              체크인 {checkIn} · 성인 {state.adults}명 자동 입력
            </span>
          </div>

          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {activeRankedZone.hotels.map((hotel) => {
              const midKrw = Math.round(
                (hotel.priceRangeKrw.min + hotel.priceRangeKrw.max) / 2
              );
              const tripUrl = buildHotelDeepLink(
                hotel.tripAffiliateRefId,
                hotel.nameEn,
                { checkIn, checkOut, adults: state.adults }
              );
              const agodaUrl = buildHotelDeepLink(
                hotel.agodaAffiliateRefId,
                hotel.nameEn,
                { checkIn, checkOut, adults: state.adults }
              );
              const isApplied = appliedHotelId === hotel.id;

              return (
                <article
                  key={hotel.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-extrabold text-blue-700">
                        {hotel.conceptTag}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                        1박 {formatKrw(hotel.priceRangeKrw.min)}~
                        {formatKrw(hotel.priceRangeKrw.max)}
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-extrabold text-slate-900">
                      {hotel.nameKo}
                    </h4>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {hotel.stationNameKo} 도보 {hotel.walkFromStationMin}분
                      {hotel.hasOnsen ? " · 대욕장 보유" : ""}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      {hotel.oneLineReason}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={tripUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() =>
                          trackAffiliateClick({
                            partner: "trip",
                            refId: hotel.tripAffiliateRefId,
                            source: `stay_matcher_${cityId}_${hotel.id}`,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-blue-800 transition-colors"
                      >
                        <span>트립닷컴 요금 보기</span>
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>
                      <a
                        href={agodaUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() =>
                          trackAffiliateClick({
                            partner: "agoda",
                            refId: hotel.agodaAffiliateRefId,
                            source: `stay_matcher_${cityId}_${hotel.id}`,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
                      >
                        <span>아고다 비교</span>
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        applyHotelToBudget(hotel.id, hotel.zoneId, midKrw)
                      }
                      className={`w-full rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                        isApplied
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {isApplied
                        ? "✓ 내 총예산표 숙소 단가에 반영됨"
                        : `내 총예산표에 1박 ${formatKrw(midKrw)} 반영하기`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Next step bridge to Shopping */}
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl bg-slate-900 p-4 text-white sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-bold text-emerald-300">
              다음 단계 · 2026.11 신 사후환급제 반영
            </div>
            <div className="mt-0.5 text-sm font-extrabold">
              돈키호테·위스키 한·일 가격 비교하고 내 쇼핑 예산 담기
            </div>
          </div>
          <Link
            href="/shopping/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-slate-900 hover:bg-blue-50"
          >
            <span>쇼핑·면세 계산기</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
