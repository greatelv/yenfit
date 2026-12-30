"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { formatJpy, formatKrw } from "@/lib/data";
import { REFUND_FEE_RATES, type RefundMethod } from "@/lib/shopping-engine";
import { useYenFit } from "./YenFitProvider";

export function TaxFreeQuickCalculator() {
  const { effectiveFx } = useYenFit();
  const [general10Jpy, setGeneral10Jpy] = useState(11000);
  const [food8Jpy, setFood8Jpy] = useState(3240);
  const [method, setMethod] = useState<RefundMethod>("card");

  const excl10 = Math.floor(general10Jpy / 1.1);
  const excl8 = Math.floor(food8Jpy / 1.08);
  const totalExcl = excl10 + excl8;
  const totalIncl = general10Jpy + food8Jpy;
  const qualified = totalExcl >= 5000;

  const grossRefund = qualified ? totalIncl - totalExcl : 0;
  const feeRate = REFUND_FEE_RATES[method].rate;
  const feeJpy = qualified ? Math.round(totalIncl * feeRate) : 0;
  const netRefundJpy = Math.max(0, grossRefund - feeJpy);
  const finalPayJpy = totalIncl - netRefundJpy;

  return (
    <section className="rounded-2xl border-2 border-blue-600 bg-white p-5 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Calculator className="h-5 w-5 text-blue-700" />
        <h2 className="text-lg font-black text-slate-900">
          2026.11 신 사후환급액 즉시 계산기 (영수증 합산)
        </h2>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        돈키호테·드럭스토어 영수증의 10% 품목(의약품·화장품·위스키·의류)과 8%
        품목(과자·식품) 결제액을 입력하세요.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold text-slate-700">
            10% 일반·의약품·주류·화장품 결제액 (세금포함 ¥)
          </label>
          <input
            type="number"
            min={0}
            step={500}
            value={general10Jpy}
            onChange={(e) => setGeneral10Jpy(Math.max(0, Number(e.target.value)))}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-extrabold tabular-nums text-slate-900"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            세전 약 {formatJpy(excl10)} · 소비세 {formatJpy(general10Jpy - excl10)}
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            8% 식품·과자·음료 결제액 (세금포함 ¥)
          </label>
          <input
            type="number"
            min={0}
            step={500}
            value={food8Jpy}
            onChange={(e) => setFood8Jpy(Math.max(0, Number(e.target.value)))}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-extrabold tabular-nums text-slate-900"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            세전 약 {formatJpy(excl8)} · 소비세 {formatJpy(food8Jpy - excl8)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {(Object.keys(REFUND_FEE_RATES) as RefundMethod[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMethod(m)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              method === m
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {REFUND_FEE_RATES[m].label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            매장 선결제 총액
          </div>
          <div className="mt-1 text-lg font-black text-slate-900 tabular-nums">
            {formatJpy(totalIncl)}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            약 {formatKrw(totalIncl * effectiveFx.jpyToKrw)}
          </div>
        </div>

        <div
          className={`rounded-xl p-3.5 ${
            qualified ? "bg-emerald-50" : "bg-amber-50"
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-700">
            공항 반출 확인 후 예상 실환급액
          </div>
          <div
            className={`mt-1 text-lg font-black tabular-nums ${
              qualified ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {qualified
              ? `${formatJpy(netRefundJpy)}`
              : `미달 (세전 ${formatJpy(5000 - totalExcl)} 부족)`}
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {qualified
              ? `약 ${formatKrw(netRefundJpy * effectiveFx.jpyToKrw)} 환급`
              : "동일 매장·당일 세전 5,000엔 필요"}
          </div>
        </div>

        <div className="rounded-xl bg-blue-50 p-3.5">
          <div className="text-[11px] font-semibold text-blue-800">
            최종 실부담액
          </div>
          <div className="mt-1 text-lg font-black text-blue-800 tabular-nums">
            {formatKrw(finalPayJpy * effectiveFx.jpyToKrw)}
          </div>
          <div className="text-xs text-blue-700 tabular-nums">
            {formatJpy(finalPayJpy)} (100엔={Math.round(effectiveFx.jpyToKrw * 100)}원)
          </div>
        </div>
      </div>
    </section>
  );
}
