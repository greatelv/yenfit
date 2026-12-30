"use client";

import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { useYenFit } from "./YenFitProvider";

export function FxControlBar({ compact = false }: { compact?: boolean }) {
  const { fx, effectiveFx, state, updateState, resetCustomRate } = useYenFit();

  const base100 = Math.round(fx.jpyToKrw * 100);
  const current100 = Math.round(effectiveFx.jpyToKrw * 100);

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${
        compact ? "p-3" : "p-4"
      } shadow-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-blue-700" />
          <span className="text-xs font-bold text-slate-900">
            계산 적용 환율 (100엔 기준)
          </span>
          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-sm font-extrabold text-blue-700 tabular-nums">
            {current100.toLocaleString("ko-KR")}원
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={resetCustomRate}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
              !state.customRate100Jpy
                ? "bg-blue-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            오늘 기준 ({base100}원)
          </button>
          <button
            type="button"
            onClick={() =>
              updateState({
                customRate100Jpy: Math.round(base100 * 1.015),
              })
            }
            className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
          >
            신용카드 +1.5% ({Math.round(base100 * 1.015)}원)
          </button>
          <button
            type="button"
            onClick={() => updateState({ customRate100Jpy: 880 })}
            className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
          >
            엔저 880원 가정
          </button>
          {state.customRate100Jpy ? (
            <button
              type="button"
              onClick={resetCustomRate}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
              title="오늘 환율로 초기화"
            >
              <RefreshCw className="h-3 w-3" />
              초기화
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
          750원
        </span>
        <input
          type="range"
          min={750}
          max={1150}
          step={5}
          value={current100}
          onChange={(e) =>
            updateState({ customRate100Jpy: Number(e.target.value) })
          }
          aria-label="100엔당 원화 환율 조절"
          className="yenfit-slider flex-1"
        />
        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
          1,150원
        </span>
      </div>

      <p className="mt-1.5 text-[11px] text-slate-400">
        기준일 {fx.updatedAt} · {fx.source} (트래블월렛·트래블로그 환전 환율을
        슬라이더로 직접 맞춰보세요)
      </p>
    </div>
  );
}
