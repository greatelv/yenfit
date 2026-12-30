"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Minus,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import {
  buildCoupangSearchLink,
  formatJpy,
  formatKrw,
  SHOPPING_CATALOG,
} from "@/lib/data";
import type { ShoppingCategory, ShoppingItem } from "@/lib/schemas";
import {
  calculateBasketSummary,
  compareSingleItem,
  REFUND_FEE_RATES,
  resolveStoreChannel,
  STORE_CHANNEL_META,
  type RefundMethod,
  type StoreChannel,
} from "@/lib/shopping-engine";
import { trackAffiliateClick } from "@/lib/share-state";
import { useYenFit } from "./YenFitProvider";
import { FxControlBar } from "./FxControlBar";

const CATEGORY_TABS: Array<{ id: ShoppingCategory | "all"; label: string }> = [
  { id: "all", label: "전체" },
  { id: "drugstore", label: "드럭스토어 (10%)" },
  { id: "whiskey", label: "위스키·사케 (10%)" },
  { id: "snack", label: "과자·식품 (8%)" },
  { id: "beauty", label: "뷰티·향수 (10%)" },
  { id: "fashion", label: "패션 (10%)" },
  { id: "hobby", label: "가전·문구 (10%)" },
];

const CATALOG_MAP = new Map<string, ShoppingItem>(
  SHOPPING_CATALOG.items.map((item) => [item.slug, item])
);

export function ShoppingExplorerClient() {
  const {
    effectiveFx,
    state,
    updateState,
    setBasketQty,
    updateBasketItemPrice,
  } = useYenFit();

  const [category, setCategory] = useState<ShoppingCategory | "all">("all");
  const [storeFilter, setStoreFilter] = useState<StoreChannel | "all">("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "savings" | "discount" | "popular" | "korea_better"
  >("popular");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editingVal, setEditingVal] = useState("");
  const [showAirportSteps, setShowAirportSteps] = useState(false);

  const basketMap = useMemo(
    () => new Map(state.basket.map((b) => [b.slug, b])),
    [state.basket]
  );

  const basketSummary = useMemo(
    () =>
      calculateBasketSummary(
        state.basket,
        CATALOG_MAP,
        effectiveFx,
        state.refundMethod
      ),
    [state.basket, effectiveFx, state.refundMethod]
  );

  const comparedItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = SHOPPING_CATALOG.items
      .filter((item) => {
        if (category !== "all" && item.category !== category) return false;
        if (
          storeFilter !== "all" &&
          resolveStoreChannel(item) !== storeFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          item.nameKo.toLowerCase().includes(q) ||
          item.nameJa.toLowerCase().includes(q) ||
          item.recommendedStores.some((s) => s.toLowerCase().includes(q))
        );
      })
      .map((item) => {
        const entry = basketMap.get(item.slug);
        return compareSingleItem(
          item,
          effectiveFx,
          state.refundMethod,
          entry?.customJpTaxIncludedJpy
        );
      });

    list.sort((a, b) => {
      if (sortBy === "savings") {
        return b.savingsKrwWithRefund - a.savingsKrwWithRefund;
      }
      if (sortBy === "discount") {
        return b.savingsPctWithRefund - a.savingsPctWithRefund;
      }
      if (sortBy === "korea_better") {
        return a.savingsKrwWithRefund - b.savingsKrwWithRefund;
      }
      // popular
      const ra = a.item.popularRank ?? 999;
      const rb = b.item.popularRank ?? 999;
      if (ra !== rb) return ra - rb;
      return b.savingsKrwWithRefund - a.savingsKrwWithRefund;
    });

    return list;
  }, [category, storeFilter, query, sortBy, basketMap, effectiveFx, state.refundMethod]);

  const taxFreeProgressPct = Math.min(
    100,
    Math.round((basketSummary.eligibleTaxExcludedJpy / 5000) * 100)
  );

  const startPriceEdit = (slug: string, currentPrice: number) => {
    setEditingSlug(slug);
    setEditingVal(String(currentPrice));
  };

  const commitPriceEdit = (slug: string) => {
    const num = Number(editingVal.replace(/[^0-9]/g, ""));
    if (num >= 50 && num <= 5000000) {
      updateBasketItemPrice(slug, num);
    }
    setEditingSlug(null);
  };

  return (
    <div className="space-y-6">
      <FxControlBar />

      {/* 2026.11 New Refund Method Live Basket & Korea Customs Monitor */}
      <section className="rounded-2xl border-2 border-slate-900 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              2026.11 신(新) 사후환급제 적용
            </span>
            <h2 className="mt-1 text-lg font-black text-slate-900">
              내 일본 쇼핑 바구니 ({basketSummary.totalQty}개 담김)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(REFUND_FEE_RATES) as RefundMethod[]).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => updateState({ refundMethod: method })}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  state.refundMethod === method
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {method === "card"
                  ? "카드 환급 (0%)"
                  : method === "card_fee_1"
                    ? "대행사 카드 (1%)"
                    : "공항 현금 (3%)"}
              </button>
            ))}
          </div>
        </div>

        {/* Per-Store-Channel 5,000 JPY Receipt Breakdown (Sprint 5!) */}
        {basketSummary.channelBreakdowns.length > 0 ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">
                매장별 영수증 사후환급 판정 (동일 매장·당일 세전 5,000엔 기준)
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                공항 출국장 면세점은 5,000엔 기준 없이 즉시 면세
              </span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {basketSummary.channelBreakdowns.map((ch) => (
                <div
                  key={ch.channel}
                  className={`rounded-lg border p-2.5 text-xs ${
                    ch.isQualified
                      ? "border-emerald-200 bg-emerald-50/70"
                      : "border-amber-200 bg-amber-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-extrabold text-slate-900">
                      {ch.label} ({ch.itemQty}개)
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                        ch.isQualified
                          ? "bg-emerald-600 text-white"
                          : "bg-amber-500 text-white"
                      }`}
                    >
                      {ch.isInstantDutyFree
                        ? "즉시 면세"
                        : ch.isQualified
                          ? "환급 달성"
                          : `${formatJpy(ch.shortfallJpy)} 부족`}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                    <span>세전 {formatJpy(ch.taxExcludedJpy)}</span>
                    <span className="font-bold text-emerald-700">
                      {ch.isQualified
                        ? ch.isInstantDutyFree
                          ? `즉시 -${formatJpy(ch.netRefundJpy)}`
                          : `환급 -${formatJpy(ch.netRefundJpy)}`
                        : "환급 0엔"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700">
                일본 사후환급 기준 (동일 매장·당일 세전 5,000엔 이상)
              </span>
              <span className="font-extrabold tabular-nums text-amber-700">
                품목을 담아 매장별 환급액을 계산해 보세요
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${taxFreeProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* 3-Step Money Flow */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">
              ① 매장 선결제액 (소비세 8%/10% 포함)
            </div>
            <div className="mt-1 text-lg font-black text-slate-900 tabular-nums">
              {formatJpy(basketSummary.totalUpfrontPayJpy)}
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              약 {formatKrw(basketSummary.totalUpfrontPayKrw)}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <div className="text-[11px] font-semibold text-emerald-800">
              ② 공항 반출 확인 후 예상 실환급액
            </div>
            <div className="mt-1 text-lg font-black text-emerald-700 tabular-nums">
              -{formatJpy(basketSummary.netRefundJpy)}
            </div>
            <div className="text-xs font-semibold text-emerald-700 tabular-nums">
              약 {formatKrw(basketSummary.netRefundKrw)} 환급
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
            <div className="text-[11px] font-semibold text-blue-800">
              ③ 최종 실부담액 (한국 시중가 대비)
            </div>
            <div className="mt-1 text-lg font-black text-blue-800 tabular-nums">
              {formatKrw(basketSummary.netFinalCostKrw)}
            </div>
            <div
              className={`text-xs font-extrabold tabular-nums ${
                basketSummary.totalSavingsKrw >= 0
                  ? "text-emerald-700"
                  : "text-rose-600"
              }`}
            >
              {basketSummary.totalSavingsKrw >= 0
                ? `한국 대비 약 ${formatKrw(basketSummary.totalSavingsKrw)} 절약!`
                : `한국 대비 ${formatKrw(Math.abs(basketSummary.totalSavingsKrw))} 손해`}
            </div>
          </div>
        </div>

        {/* Korea 2026 Customs Allowance Monitor */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <div
            className={`rounded-xl border p-3 text-xs ${
              basketSummary.customs.isGeneralOverLimit
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <div className="font-bold">한국 입국 일반 면세 (기본)</div>
            <div className="mt-0.5 text-sm font-black tabular-nums">
              ${basketSummary.customs.generalGoodsUsd} / $
              {basketSummary.customs.generalLimitUsd}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 text-xs ${
              basketSummary.customs.isAlcoholOverLimit
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <div className="font-bold">주류 별도 면세 (병 수 제한 없음)</div>
            <div className="mt-0.5 text-sm font-black tabular-nums">
              {(basketSummary.customs.alcoholMl / 1000).toFixed(2)}L / 2.0L · $
              {basketSummary.customs.alcoholUsd} / $400
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 text-xs ${
              basketSummary.customs.isPerfumeOverLimit
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <div className="font-bold">향수 별도 면세</div>
            <div className="mt-0.5 text-sm font-black tabular-nums">
              {basketSummary.customs.perfumeMl}mL /{" "}
              {basketSummary.customs.perfumeLimitMl}mL
            </div>
          </div>
        </div>

        {/* Mixed Store Channel Reminder (Sprint 1 M-3) */}
        {basketSummary.hasMixedStoreTypes ? (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
            💡 <strong>매장 분리 주의:</strong> 바구니에 서로 다른 매장 유형(시내
            매장·백화점·공항 면세점 등)이 섞여 있습니다. 2026.11 사후환급은{" "}
            <strong>동일 매장·당일 영수증 합산 세전 5,000엔 이상</strong>일 때만
            적용됩니다.
          </div>
        ) : null}

        {/* Customs Warning Alert */}
        {basketSummary.customs.warnings.length > 0 ? (
          <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900">
            <div className="flex items-center gap-1.5 font-extrabold">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
              한국 입국 면세 한도 초과 경고!
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {basketSummary.customs.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Basket Items Quick Chips + Airport Checklist Toggle */}
        {state.basket.length > 0 ? (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                담은 품목 ({state.basket.length}종)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAirportSteps((v) => !v)}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  {showAirportSteps
                    ? "공항 반출 절차 접기"
                    : "2026 공항 사후환급 4단계 보기"}
                </button>
                <button
                  type="button"
                  onClick={() => updateState({ basket: [] })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" /> 비우기
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {state.basket.map((b) => {
                const item = CATALOG_MAP.get(b.slug);
                if (!item) return null;
                return (
                  <span
                    key={b.slug}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    <span>{item.nameKo.split(" ")[0]}</span>
                    <button
                      type="button"
                      onClick={() => setBasketQty(b.slug, b.qty - 1)}
                      className="rounded-full bg-white p-0.5 text-slate-600 hover:bg-slate-200"
                      aria-label="수량 감소"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="tabular-nums font-bold">{b.qty}</span>
                    <button
                      type="button"
                      onClick={() => setBasketQty(b.slug, b.qty + 1)}
                      className="rounded-full bg-white p-0.5 text-slate-600 hover:bg-slate-200"
                      aria-label="수량 증가"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}

        {showAirportSteps ? (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
            <div className="font-extrabold">
              2026.11 신 사후환급제 공항 출국 4단계 (위탁수하물 전 필수!)
            </div>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 leading-relaxed">
              <li>
                <strong>수하물 부치기 전:</strong> 면세 구매품을 꺼내기 쉽게
                둔 채 공항 세관 키오스크 구역으로 먼저 이동하세요.
              </li>
              <li>
                <strong>여권/QR 스캔:</strong> 키오스크 초록불이면 즉시 통과,
                빨간불이면 세관 직원에게 실물 확인을 받습니다.
              </li>
              <li>
                <strong>개봉·사용 절대 주의:</strong> 영수증 내 물건 중 단
                하나만 현지에서 먹거나 써도 영수증 전체 환급이 취소됩니다.
              </li>
              <li>
                <strong>확인 완료 후 수하물 위탁:</strong> 항공사 카운터에
                캐리어를 부치고 출국하면 카드/모바일로 소비세가 환급됩니다.
              </li>
            </ol>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <Link
            href="/tax-free-2026/"
            className="text-xs font-bold text-slate-600 hover:text-blue-700"
          >
            2026.11 신 사후환급제 상세 가이드 →
          </Link>
          <Link
            href="/budget/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
          >
            <span>총예산 리포트·카톡 공유</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Search, Category Filter & Sort */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="품목명·일본어·매장 검색 (예: 카베진, 히비키, 닛카, 돈키호테, 포터)"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | "savings"
                  | "discount"
                  | "popular"
                  | "korea_better"
              )
            }
            aria-label="정렬 기준"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800"
          >
            <option value="popular">인기순</option>
            <option value="savings">절약 금액 큰 순</option>
            <option value="discount">할인율 높은 순</option>
            <option value="korea_better">한국 구매가 유리한 순</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                category === tab.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Store Channel Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500">매장별:</span>
          {(
            [
              { id: "all", label: "전체 매장" },
              ...(Object.keys(STORE_CHANNEL_META) as StoreChannel[]).map(
                (ch) => ({
                  id: ch,
                  label: STORE_CHANNEL_META[ch].shortLabel,
                })
              ),
            ] as Array<{ id: StoreChannel | "all"; label: string }>
          ).map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setStoreFilter(ch.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                storeFilter === ch.id
                  ? "bg-blue-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          총 <strong>{comparedItems.length}개</strong> 품목 · 일본 가격표를
          눌러 매장 실제 가격으로 바로 수정할 수 있습니다.
        </p>
      </section>

      {/* Product Comparison Cards */}
      <section className="grid gap-4 md:grid-cols-2">
        {comparedItems.map((comp) => {
          const { item } = comp;
          const entry = basketMap.get(item.slug);
          const qty = entry?.qty ?? 0;
          const isEditing = editingSlug === item.slug;

          return (
            <article
              key={item.slug}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                        comp.verdict === "prohibited"
                          ? "bg-rose-700 text-white"
                          : comp.verdict === "buy_japan"
                            ? "bg-emerald-100 text-emerald-800"
                            : comp.verdict === "buy_korea"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {comp.verdictLabel}
                    </span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                      소비세 {Math.round(item.consumptionTaxRate * 100)}%
                    </span>
                    {!item.isTaxFreeEligible ? (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                        면세 제외 매장
                      </span>
                    ) : null}
                  </div>
                  {item.alcoholVolumeMl > 0 ? (
                    <span className="text-[10px] font-bold text-amber-700">
                      주류 {item.alcoholVolumeMl}mL
                    </span>
                  ) : null}
                </div>

                <Link
                  href={`/shopping/${item.slug}/`}
                  className="mt-2 block text-base font-extrabold text-slate-900 hover:text-blue-700"
                >
                  {item.nameKo}
                </Link>
                <p className="text-[11px] text-slate-400">{item.nameJa}</p>

                {/* Price comparison grid with inline edit */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>일본 실구매가(환급후)</span>
                      <button
                        type="button"
                        onClick={() =>
                          startPriceEdit(
                            item.slug,
                            comp.effectiveJpTaxIncludedJpy
                          )
                        }
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-700 hover:underline"
                        title="매장 실제 가격표 입력"
                      >
                        <Pencil className="h-2.5 w-2.5" /> 수정
                      </button>
                    </div>
                    {isEditing ? (
                      <div className="mt-1 flex items-center gap-1">
                        <input
                          type="number"
                          value={editingVal}
                          onChange={(e) => setEditingVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitPriceEdit(item.slug);
                          }}
                          className="w-20 rounded border border-blue-400 bg-white px-1.5 py-0.5 text-xs font-bold tabular-nums"
                          placeholder="세금포함 ¥"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => commitPriceEdit(item.slug)}
                          className="rounded bg-blue-700 px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          적용
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="mt-0.5 text-base font-black text-blue-700 tabular-nums">
                          {formatKrw(comp.netJpPaidKrwWithRefund)}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          매장결제 {formatJpy(comp.effectiveJpTaxIncludedJpy)}
                          {entry?.customJpTaxIncludedJpy ? " (직접입력)" : ""}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="border-l border-slate-200 pl-2.5">
                    <div className="text-[11px] text-slate-500">
                      국내 시중 참고가 (중위)
                    </div>
                    <div className="mt-0.5 text-base font-black text-slate-900 tabular-nums">
                      {formatKrw(comp.krRefMedianKrw)}
                    </div>
                    <div
                      className={`text-[11px] font-bold tabular-nums ${
                        comp.savingsKrwWithRefund >= 0
                          ? "text-emerald-700"
                          : "text-rose-600"
                      }`}
                    >
                      {comp.savingsKrwWithRefund >= 0
                        ? `약 ${formatKrw(comp.savingsKrwWithRefund)} 절약`
                        : `한국이 약 ${formatKrw(Math.abs(comp.savingsKrwWithRefund))} 유리`}
                    </div>
                  </div>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {item.customsProhibited && item.prohibitedReason
                    ? item.prohibitedReason
                    : item.editorialTip}
                </p>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                {item.customsProhibited ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-700">
                    <ShieldAlert className="h-3.5 w-3.5" /> 국내 반입 불가 (담기 제한)
                  </span>
                ) : qty > 0 ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => setBasketQty(item.slug, qty - 1)}
                      className="rounded bg-white p-1 text-blue-700 shadow-2xs hover:bg-blue-100"
                      aria-label="수량 줄이기"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-xs font-extrabold text-blue-900 tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBasketQty(item.slug, qty + 1)}
                      className="rounded bg-white p-1 text-blue-700 shadow-2xs hover:bg-blue-100"
                      aria-label="수량 늘리기"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBasketQty(item.slug, 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>바구니 담기</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <Link
                    href={`/shopping/${item.slug}/`}
                    className="text-xs font-bold text-slate-600 hover:text-blue-700"
                  >
                    상세 비교
                  </Link>
                  {item.customsProhibited ||
                  !(
                    item.onlineRetailAvailableInKr ??
                    (item.category !== "whiskey" &&
                      item.category !== "drugstore")
                  ) ? (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                      {item.category === "whiskey"
                        ? "오프라인 주류점 참고"
                        : "국내 오프라인 참고"}
                    </span>
                  ) : (
                    <a
                      href={buildCoupangSearchLink(item.nameKo)}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={() =>
                        trackAffiliateClick({
                          partner: "coupang",
                          refId: item.affiliateRefId,
                          source: `shopping_list_${item.slug}`,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        comp.verdict === "buy_korea"
                          ? "bg-rose-600 text-white hover:bg-rose-700"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>쿠팡 실시간가</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {comparedItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <AlertTriangle className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-700">
            검색 조건에 맞는 품목이 없습니다.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setStoreFilter("all");
              setQuery("");
            }}
            className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white"
          >
            전체 품목 보기
          </button>
        </div>
      ) : null}

      {/* Positive confirmation footnote */}
      <div className="flex items-center gap-2 rounded-xl bg-slate-100/80 p-3 text-[11px] text-slate-500">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-400" />
        <span>
          국내 참고가는 시중 정가·유통 중위가 기준이며 쿠팡 실시간 판매가와
          다를 수 있습니다. 정확한 국내 실시간 가격은 &apos;쿠팡 실시간가&apos;
          버튼에서 바로 확인하세요.
        </span>
      </div>
    </div>
  );
}
