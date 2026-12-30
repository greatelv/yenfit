import Link from "next/link";
import { ArrowRight, Building2, ShoppingBag, TrainFront } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-black text-blue-700">
        ¥
      </div>
      <h1 className="mt-4 text-2xl font-black text-slate-900 sm:text-3xl">
        찾으시는 페이지를 이동했거나 찾을 수 없습니다
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        일부 품목 슬러그가 최신 공식 명칭으로 정리되었을 수 있습니다. 아래 핵심
        계산기에서 바로 이어서 확인해 보세요.
      </p>

      <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
        <Link
          href="/pass/osaka/"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-400"
        >
          <TrainFront className="h-5 w-5 text-blue-700" />
          <div className="mt-2 text-sm font-extrabold text-slate-900">
            교통패스 계산기
          </div>
          <p className="mt-1 text-xs text-slate-500">
            오사카 · 도쿄 · 후쿠오카
          </p>
        </Link>
        <Link
          href="/stay/osaka/"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-400"
        >
          <Building2 className="h-5 w-5 text-indigo-700" />
          <div className="mt-2 text-sm font-extrabold text-slate-900">
            동선 숙소 매칭기
          </div>
          <p className="mt-1 text-xs text-slate-500">
            검증 호텔 48곳 비교
          </p>
        </Link>
        <Link
          href="/shopping/"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-emerald-400"
        >
          <ShoppingBag className="h-5 w-5 text-emerald-700" />
          <div className="mt-2 text-sm font-extrabold text-slate-900">
            한·일 쇼핑 110종
          </div>
          <p className="mt-1 text-xs text-slate-500">
            2026 사후환급·관세 계산
          </p>
        </Link>
      </div>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-3 text-xs font-extrabold text-white hover:bg-slate-800"
        >
          <span>엔핏 홈으로 이동</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
