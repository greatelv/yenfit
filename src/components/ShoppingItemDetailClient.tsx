"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Minus, Plus, ShoppingBag } from "lucide-react";
import {
  buildCoupangSearchLink,
  formatJpy,
  formatKrw,
} from "@/lib/data";
import type { ShoppingItem } from "@/lib/schemas";
import { compareSingleItem } from "@/lib/shopping-engine";
import { trackAffiliateClick } from "@/lib/share-state";
import { useYenFit } from "./YenFitProvider";
import { FxControlBar } from "./FxControlBar";

export function ShoppingItemDetailClient({ item }: { item: ShoppingItem }) {
  const { effectiveFx, state, setBasketQty, updateBasketItemPrice } =
    useYenFit();
  const basketEntry = state.basket.find((b) => b.slug === item.slug);
  const qty = basketEntry?.qty ?? 0;

  const [customInput, setCustomInput] = useState(
    String(basketEntry?.customJpTaxIncludedJpy ?? item.jpPriceTaxIncluded)
  );

  const customNum = Number(customInput.replace(/[^0-9]/g, ""));
  const validCustom =
    customNum >= 50 && customNum <= 5_000_000 ? customNum : undefined;
  const comp = compareSingleItem(
    item,
    effectiveFx,
    state.refundMethod,
    validCustom
  );

  const canShopOnlineInKr =
    !item.customsProhibited &&
    (item.onlineRetailAvailableInKr ??
      (item.category !== "whiskey" && item.category !== "drugstore"));

  return (
    <div className="space-y-5">
      <FxControlBar compact />

      <div className="rounded-2xl border-2 border-slate-900 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              comp.verdict === "prohibited"
                ? "bg-rose-700 text-white"
                : comp.verdict === "buy_japan"
                  ? "bg-emerald-600 text-white"
                  : comp.verdict === "buy_korea"
                    ? "bg-rose-600 text-white"
                    : "bg-amber-500 text-white"
            }`}
          >
            {comp.verdictLabel}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
            소비세 {Math.round(item.consumptionTaxRate * 100)}% 적용
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <label className="block text-[11px] font-bold text-slate-500">
              매장 가격표 (세금포함 ¥ · 직접 수정 가능)
            </label>
            <input
              type="number"
              min={50}
              max={5000000}
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                const val = Number(e.target.value);
                if (qty > 0) {
                  updateBasketItemPrice(
                    item.slug,
                    val >= 50 && val <= 5_000_000 ? val : undefined
                  );
                }
              }}
              className="mt-1.5 w-full rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-lg font-black text-slate-900 tabular-nums"
            />
            <div className="mt-1 text-[11px] text-slate-500">
              세전 약 {formatJpy(comp.effectiveJpTaxExcludedJpy)} (환급 예상{" "}
              {formatJpy(
                comp.effectiveJpTaxIncludedJpy - comp.netJpPaidJpyWithRefund
              )}
              )
            </div>
          </div>

          <div className="rounded-xl bg-blue-50 p-4">
            <div className="text-[11px] font-bold text-blue-800">
              일본 최종 실구매가 (2026 사후환급 후)
            </div>
            <div className="mt-1.5 text-2xl font-black text-blue-800 tabular-nums">
              {formatKrw(comp.netJpPaidKrwWithRefund)}
            </div>
            <div className="mt-1 text-[11px] text-blue-700 tabular-nums">
              환급 미적용 시 {formatKrw(comp.netJpPaidKrwNoRefund)}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-[11px] font-bold text-slate-500">
              국내 시중 참고가 ({item.krRefSource})
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
              {formatKrw(comp.krRefMedianKrw)}
            </div>
            <div
              className={`mt-1 text-xs font-extrabold tabular-nums ${
                comp.savingsKrwWithRefund >= 0
                  ? "text-emerald-700"
                  : "text-rose-600"
              }`}
            >
              {comp.savingsKrwWithRefund >= 0
                ? `일본 구매 시 약 ${formatKrw(comp.savingsKrwWithRefund)} 이득`
                : `한국 구매가 약 ${formatKrw(Math.abs(comp.savingsKrwWithRefund))} 유리`}
            </div>
          </div>
        </div>

        {item.customsProhibited && item.prohibitedReason ? (
          <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-bold text-rose-900">
            ⚠️ {item.prohibitedReason}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {item.customsProhibited ? (
            <span className="rounded-xl bg-rose-100 px-4 py-3 text-xs font-extrabold text-rose-800">
              국내 반입 금지 성분 — 바구니 담기 제한
            </span>
          ) : qty > 0 ? (
            <div className="inline-flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2">
              <button
                type="button"
                onClick={() => setBasketQty(item.slug, qty - 1)}
                className="rounded-lg bg-white p-1.5 text-blue-700 shadow-2xs"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-black text-blue-900 tabular-nums">
                바구니 {qty}개
              </span>
              <button
                type="button"
                onClick={() => setBasketQty(item.slug, qty + 1, validCustom)}
                className="rounded-lg bg-white p-1.5 text-blue-700 shadow-2xs"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setBasketQty(item.slug, 1, validCustom)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-3 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>내 사후환급 바구니에 담기</span>
            </button>
          )}

          {canShopOnlineInKr ? (
            <a
              href={buildCoupangSearchLink(item.nameKo)}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() =>
                trackAffiliateClick({
                  partner: "coupang",
                  refId: item.affiliateRefId,
                  source: `shopping_detail_${item.slug}`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-rose-700"
            >
              <span>쿠팡 실시간 가격 확인</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}

          <Link
            href="/shopping/"
            className="text-xs font-bold text-slate-600 hover:text-blue-700"
          >
            전체 쇼핑 목록으로 →
          </Link>
        </div>
      </div>
    </div>
  );
}
