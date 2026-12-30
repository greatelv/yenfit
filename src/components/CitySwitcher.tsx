"use client";

import Link from "next/link";
import { Check, MapPin } from "lucide-react";
import {
  CITY_CONFIGS,
  getCityTransit,
  SUPPORTED_CITIES,
  type SupportedCityId,
} from "@/lib/data";
import { useYenFit } from "./YenFitProvider";

interface CitySwitcherProps {
  currentCity: SupportedCityId;
  section: "pass" | "stay";
}

export function CitySwitcher({ currentCity, section }: CitySwitcherProps) {
  const { state, updateState } = useYenFit();

  const handleCitySelect = (targetCity: SupportedCityId) => {
    if (state.city === targetCity) return;
    const transit = getCityTransit(targetCity);
    const config = CITY_CONFIGS[targetCity];
    const preset = transit.presets[0];
    updateState({
      city: targetCity,
      days: preset?.days ?? 4,
      baseZoneId: preset?.baseZoneId ?? config.defaultBaseZoneId,
      airportMode: preset?.airportMode ?? config.defaultAirportMode,
      dayPlans: preset?.dayPlans ?? [],
      stayPerNightKrw: config.defaultStayPerNightKrw,
    });
  };

  return (
    <nav
      aria-label="여행 도시 선택"
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
        <MapPin className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
        <span>도시 전환</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SUPPORTED_CITIES.map((cityId) => {
          const cfg = CITY_CONFIGS[cityId];
          const active = cityId === currentCity;
          return (
            <Link
              key={cityId}
              href={`/${section}/${cityId}/`}
              aria-current={active ? "page" : undefined}
              onClick={() => handleCitySelect(cityId)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all ${
                active
                  ? "bg-blue-700 text-white shadow-xs ring-2 ring-blue-200"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-800"
              }`}
            >
              {active ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{cfg.nameKo}</span>
              {cityId === "fukuoka" ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-black tracking-wide ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  NEW
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
