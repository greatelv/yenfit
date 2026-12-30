"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  X,
} from "lucide-react";
import { formatJpy, formatKrw } from "@/lib/data";
import { calculateQuickYenSummary } from "@/lib/budget-utils";
import { useYenFit } from "./YenFitProvider";

const QUICK_ADD_AMOUNTS = [
  { label: "+100", value: 100 },
  { label: "+500", value: 500 },
  { label: "+1,000", value: 1000 },
  { label: "+5,000", value: 5000 },
] as const;

export function FloatingYenCalc() {
  const { effectiveFx } = useYenFit();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const inputId = useId();

  const [priceInput, setPriceInput] = useState<string>("5500");
  const [taxRate, setTaxRate] = useState<0.1 | 0.08>(0.1);

  const numericPrice = useMemo(() => {
    const cleaned = priceInput.replace(/[^0-9]/g, "");
    if (!cleaned) return 0;
    return Math.min(100_000_000, Number(cleaned));
  }, [priceInput]);

  const summary = useMemo(
    () => calculateQuickYenSummary(numericPrice, taxRate, effectiveFx.jpyToKrw),
    [numericPrice, taxRate, effectiveFx.jpyToKrw]
  );

  // Safari fallback for declarative <dialog closedby="any"> light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const handleOpen = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  };

  const handleClose = () => {
    dialogRef.current?.close();
  };

  const handleAdd = (delta: number) => {
    const next = Math.min(100_000_000, numericPrice + delta);
    setPriceInput(String(next));
  };

  const handleClear = () => {
    setPriceInput("");
    inputRef.current?.focus();
  };

  const rate100 = Math.round(effectiveFx.jpyToKrw * 100);
  const thresholdPct = Math.min(
    100,
    Math.round((summary.taxExcludedJpy / 5000) * 100)
  );

  return (
    <>
      {/* Floating Action Pill above Mobile Bottom Tab Bar */}
      <button
        type="button"
        onClick={handleOpen}
        aria-haspopup="dialog"
        aria-label="현지 쇼핑용 빠른 엔화 계산기 열기"
        className="fixed bottom-16 right-4 z-40 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-700/80 bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white shadow-lg shadow-slate-900/25 transition-all hover:bg-blue-700 hover:border-blue-600 active:scale-95 md:bottom-6 md:right-6 md:px-4 md:py-2.5 md:text-sm"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-black text-white">
          ¥
        </span>
        <span>빠른계산</span>
      </button>

      {/* Native Modal Dialog Drawer (Bottom Sheet on Mobile, Centered Card on Desktop) */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
        className="yenfit-sheet"
      >
        <div className="max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-slate-200 bg-white shadow-2xl md:rounded-2xl">
          {/* Mobile grab handle visual cue */}
          <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-slate-300" />
          </div>

          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 pb-3.5 pt-3 md:pt-4">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id={titleId}
                  className="text-sm font-black tracking-tight text-slate-900 sm:text-base"
                >
                  현지 쇼핑 빠른 엔화 계산기
                </h2>
                <p className="text-[11px] font-semibold text-blue-700 tabular-nums">
                  적용 환율 100엔 = {rate100.toLocaleString("ko-KR")}원
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="빠른 엔화 계산기 닫기"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="space-y-4 p-5">
            {/* Price Input */}
            <div>
              <label
                htmlFor={inputId}
                className="flex items-center justify-between text-xs font-bold text-slate-700"
              >
                <span>일본 매장 가격표 (세금포함 ¥)</span>
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  세전 약 {formatJpy(summary.taxExcludedJpy)}
                </span>
              </label>

              <div className="relative mt-1.5">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-black text-blue-700"
                  aria-hidden="true"
                >
                  ¥
                </span>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  placeholder="0"
                  value={priceInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, "");
                    setPriceInput(digits.slice(0, 8));
                  }}
                  className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-3 pl-9 pr-4 text-right text-2xl font-black text-slate-900 tabular-nums outline-none transition-colors focus:border-blue-600 focus:bg-white"
                />
              </div>

              {/* Quick Increment Buttons + Clear */}
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {QUICK_ADD_AMOUNTS.map((btn) => (
                  <button
                    key={btn.value}
                    type="button"
                    onClick={() => handleAdd(btn.value)}
                    className="min-h-10 rounded-lg border border-slate-200 bg-white px-1 py-2 text-xs font-extrabold text-slate-700 tabular-nums transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
                  >
                    {btn.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="입력 금액 초기화"
                  className="min-h-10 rounded-lg border border-rose-200 bg-rose-50 px-1 py-2 text-xs font-black text-rose-700 transition-colors hover:bg-rose-100 active:scale-95"
                >
                  C
                </button>
              </div>
            </div>

            {/* 10% vs 8% Tax Toggle */}
            <div
              className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label="일본 소비세율 선택"
            >
              <button
                type="button"
                aria-pressed={taxRate === 0.1}
                onClick={() => setTaxRate(0.1)}
                className={`min-h-10 rounded-lg px-2 py-2 text-xs font-extrabold transition-all ${
                  taxRate === 0.1
                    ? "bg-blue-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                10% 일반·의약품·주류
              </button>
              <button
                type="button"
                aria-pressed={taxRate === 0.08}
                onClick={() => setTaxRate(0.08)}
                className={`min-h-10 rounded-lg px-2 py-2 text-xs font-extrabold transition-all ${
                  taxRate === 0.08
                    ? "bg-blue-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                8% 식품
              </button>
            </div>

            {/* Output 1: Upfront Store Payment (TravelWallet vs Normal Card +1.5%) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-extrabold text-slate-600">
                ① 매장 선결제 예상 원화 (세금포함 기준)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-blue-200 bg-white p-2.5">
                  <div className="text-[10px] font-bold text-blue-700">
                    트래블월렛 기준 (0%)
                  </div>
                  <div className="mt-0.5 text-base font-black text-slate-900 tabular-nums">
                    {formatKrw(summary.upfrontTravelWalletKrw)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="text-[10px] font-bold text-slate-500">
                    일반카드 (+1.5%)
                  </div>
                  <div className="mt-0.5 text-base font-black text-slate-700 tabular-nums">
                    {formatKrw(summary.upfrontNormalCardKrw)}
                  </div>
                  {summary.cardFeeDiffKrw > 0 ? (
                    <div className="text-[10px] font-semibold text-rose-600 tabular-nums">
                      +{formatKrw(summary.cardFeeDiffKrw)} 수수료
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Output 2: 2026.11 Post-Departure Refund Net Cost & Refund Amount */}
            <div
              className={`rounded-xl border p-3.5 ${
                summary.isTaxFreeQualified
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-slate-700">
                  ② 2026.11 사후환급 후 실부담 & 예상 환급액
                </span>
                <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                  수수료 0% 카드환급
                </span>
              </div>

              {numericPrice === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  일본 매장 가격표 금액(¥)을 입력하면 즉시 계산됩니다.
                </p>
              ) : summary.isTaxFreeQualified ? (
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-800">
                      환급 후 최종 실부담
                    </div>
                    <div className="text-2xl font-black text-emerald-700 tabular-nums">
                      {formatKrw(summary.actualNetCostKrw)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-semibold text-slate-600">
                      공항 예상 환급액
                    </div>
                    <div className="text-sm font-extrabold text-emerald-700 tabular-nums">
                      +{formatJpy(summary.actualRefundJpy)}
                    </div>
                    <div className="text-xs font-bold text-emerald-600 tabular-nums">
                      (약 {formatKrw(summary.actualRefundKrw)})
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        단품 단독 결제 시 실부담
                      </div>
                      <div className="text-xl font-black text-slate-900 tabular-nums">
                        {formatKrw(summary.actualNetCostKrw)}
                      </div>
                    </div>
                    <span className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-extrabold text-amber-800">
                      단독 환급 ¥0
                    </span>
                  </div>
                  <div className="rounded-lg border border-dashed border-emerald-300 bg-emerald-50/50 px-2.5 py-2 text-[11px] text-emerald-900 tabular-nums">
                    <strong>동일 매장 세전 ¥5,000 합산 시:</strong> 실부담{" "}
                    <strong>
                      {formatKrw(summary.netAfterRefundIfQualifiedKrw)}
                    </strong>{" "}
                    (환급 {formatJpy(summary.refundIfQualifiedJpy)} / 약{" "}
                    {formatKrw(summary.refundIfQualifiedKrw)})
                  </div>
                </div>
              )}
            </div>

            {/* Output 3: 5,000 JPY Tax-Excluded Threshold Gauge */}
            <div
              className={`rounded-xl border p-3.5 ${
                numericPrice === 0
                  ? "border-slate-200 bg-slate-50"
                  : summary.isTaxFreeQualified
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-amber-200 bg-amber-50/70"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-800">
                  {summary.isTaxFreeQualified ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="h-4 w-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                  )}
                  <span>③ 세전 5,000엔 면세 기준</span>
                </span>
                <span className="font-extrabold tabular-nums text-slate-700">
                  {formatJpy(summary.taxExcludedJpy)} / ¥5,000
                </span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/90">
                <div
                  className={`h-full rounded-full transition-all ${
                    summary.isTaxFreeQualified
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                  style={{ width: `${thresholdPct}%` }}
                />
              </div>

              <p
                className={`mt-1.5 text-[11px] font-bold ${
                  numericPrice === 0
                    ? "text-slate-500"
                    : summary.isTaxFreeQualified
                      ? "text-emerald-800"
                      : "text-amber-900"
                }`}
              >
                {numericPrice === 0
                  ? "동일 매장·당일 세전 5,000엔 이상 결제 시 출국 공항에서 사후환급됩니다."
                  : summary.isTaxFreeQualified
                    ? "✓ 면세 기준 충족! 출국 공항 세관 반출 확인 후 소비세가 환급됩니다."
                    : `기준까지 세전 ${formatJpy(summary.shortfallForTaxFreeJpy)} 부족합니다. 같은 매장 당일 영수증을 합산하세요.`}
              </p>
            </div>

            {/* Footer Links */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-bold">
              <Link
                href="/shopping/"
                onClick={handleClose}
                className="inline-flex items-center gap-1 text-blue-700 hover:underline"
              >
                <span>한·일 가격비교 바구니</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/tax-free-2026/"
                onClick={handleClose}
                className="text-slate-500 hover:text-slate-800 hover:underline"
              >
                2026 환급 절차 보기
              </Link>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
