"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calculator,
  Home,
  ReceiptText,
  ShoppingBag,
  TrainFront,
  Wallet,
} from "lucide-react";
import { isSupportedCity, type SupportedCityId } from "@/lib/data";
import { useYenFit } from "./YenFitProvider";

export function AppHeader() {
  const pathname = usePathname() || "/";
  const { effectiveFx, state } = useYenFit();

  const basketCount = state.basket.reduce((s, b) => s + b.qty, 0);
  const rate100 = Math.round(effectiveFx.jpyToKrw * 100);

  // Derive current city from URL if on /pass/{city} or /stay/{city}, else from saved state
  const pathMatch = pathname.match(/^\/(?:pass|stay)\/([^/]+)/);
  const navCity: SupportedCityId =
    pathMatch && isSupportedCity(pathMatch[1])
      ? pathMatch[1]
      : isSupportedCity(state.city)
        ? state.city
        : "osaka";

  const navItems = [
    {
      key: "pass",
      href: `/pass/${navCity}/`,
      matchPrefix: "/pass",
      label: "교통패스",
      icon: TrainFront,
    },
    {
      key: "stay",
      href: `/stay/${navCity}/`,
      matchPrefix: "/stay",
      label: "숙소매칭",
      icon: Building2,
    },
    {
      key: "shopping",
      href: "/shopping/",
      matchPrefix: "/shopping",
      label: "쇼핑·면세",
      icon: ShoppingBag,
    },
    {
      key: "tax-free",
      href: "/tax-free-2026/",
      matchPrefix: "/tax-free-2026",
      label: "2026 환급",
      icon: ReceiptText,
    },
    {
      key: "budget",
      href: "/budget/",
      matchPrefix: "/budget",
      label: "총예산",
      icon: Wallet,
    },
  ];

  const isActive = (matchPrefix: string) => {
    if (matchPrefix === "/") return pathname === "/";
    return pathname.startsWith(matchPrefix);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap group"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-sm font-black text-white shadow-sm group-hover:bg-blue-800 transition-colors">
              ¥
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                엔핏 <span className="text-blue-700">YenFit</span>
              </span>
              <span className="hidden text-[10px] font-medium text-slate-500 lg:block">
                일본 여행·쇼핑 손익 계산기
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-0.5 md:flex lg:gap-1"
            aria-label="주 메뉴"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.matchPrefix);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors lg:px-3 lg:text-sm ${
                    active
                      ? "bg-blue-50 text-blue-700 font-bold"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.key === "shopping" && basketCount > 0 ? (
                    <span className="ml-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {basketCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/shopping/"
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors tabular-nums"
              title="기준 환율 확인 및 변경"
            >
              <Calculator
                className="h-3.5 w-3.5 text-blue-600"
                aria-hidden="true"
              />
              <span>100엔 = {rate100.toLocaleString("ko-KR")}원</span>
              {state.customRate100Jpy ? (
                <span className="rounded bg-blue-700 px-1 py-0.2 text-[9px] text-white">
                  직접설정
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar for thumb-friendly in-trip usage */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
        aria-label="모바일 하단 메뉴"
      >
        <div className="grid grid-cols-5">
          {[
            { key: "home", href: "/", matchPrefix: "/", label: "홈", icon: Home },
            {
              key: "pass",
              href: `/pass/${navCity}/`,
              matchPrefix: "/pass",
              label: "패스",
              icon: TrainFront,
            },
            {
              key: "stay",
              href: `/stay/${navCity}/`,
              matchPrefix: "/stay",
              label: "숙소",
              icon: Building2,
            },
            {
              key: "shopping",
              href: "/shopping/",
              matchPrefix: "/shopping",
              label: "쇼핑",
              icon: ShoppingBag,
            },
            {
              key: "budget",
              href: "/budget/",
              matchPrefix: "/budget",
              label: "예산",
              icon: Wallet,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = isActive(item.matchPrefix);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold ${
                  active ? "text-blue-700 font-bold" : "text-slate-500"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
                {item.key === "shopping" && basketCount > 0 ? (
                  <span className="absolute right-3 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white tabular-nums">
                    {basketCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
