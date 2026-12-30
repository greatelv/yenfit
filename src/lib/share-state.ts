import LZString from "lz-string";
import { YenFitSharedStateSchema } from "./schemas";
import type { BasketEntry, RefundMethod } from "./shopping-engine";
import type { DayPlanInput } from "./pass-engine";

export interface YenFitSharedState {
  v: 1;
  city: "osaka" | "tokyo" | "fukuoka";
  days: number;
  adults: number;
  baseZoneId: string;
  airportMode: string;
  dayPlans: DayPlanInput[];
  stayPerNightKrw: number;
  foodTier: "budget" | "standard" | "gourmet";
  refundMethod: RefundMethod;
  basket: BasketEntry[];
  checkedItems: string[];
  customRate100Jpy?: number;
}

export const STORAGE_KEY = "yenfit_state_v1";
const MAX_ENCODED_LENGTH = 8192;
const MAX_DECOMPRESSED_LENGTH = 32768;

export const DEFAULT_SHARED_STATE: YenFitSharedState = {
  v: 1,
  city: "osaka",
  days: 4,
  adults: 2,
  baseZoneId: "namba",
  airportMode: "rapit",
  dayPlans: [
    {
      day: 1,
      label: "도착 & 난바·도톤보리",
      spots: ["namba"],
      attractions: ["dotonbori-cruise"],
    },
    {
      day: 2,
      label: "교토 당일치기",
      spots: ["gion", "arashiyama"],
      attractions: [],
    },
    {
      day: 3,
      label: "USJ 종일",
      spots: ["usj"],
      attractions: ["usj-1day"],
    },
    {
      day: 4,
      label: "우메다 쇼핑 & 출국",
      spots: ["umeda"],
      attractions: [],
    },
  ],
  stayPerNightKrw: 150000,
  foodTier: "standard",
  refundMethod: "card",
  basket: [
    { slug: "donki-cabagin-300", qty: 1 },
    { slug: "salonpas-140", qty: 2 },
    { slug: "nikka-from-the-barrel-500", qty: 1 },
    { slug: "ichiran-ramen-5pack", qty: 1 },
  ],
  checkedItems: [],
};

export const FOOD_DAILY_JPY: Record<
  YenFitSharedState["foodTier"],
  { jpy: number; label: string; desc: string }
> = {
  budget: {
    jpy: 4500,
    label: "가성비 (편의점·라멘·규동)",
    desc: "1일 약 4,500엔",
  },
  standard: {
    jpy: 7500,
    label: "표준 (맛집·카페·이자카야)",
    desc: "1일 약 7,500엔",
  },
  gourmet: {
    jpy: 13000,
    label: "미식 (오마카세·와규·위스키바)",
    desc: "1일 약 13,000엔",
  },
};

function sanitizeParsedState(rawObj: unknown): YenFitSharedState | null {
  const result = YenFitSharedStateSchema.safeParse(rawObj);
  if (!result.success) return null;
  const d = result.data;

  return {
    v: 1,
    city: d.city,
    days: d.days,
    adults: d.adults,
    baseZoneId: d.baseZoneId,
    airportMode: d.airportMode,
    dayPlans: d.dayPlans,
    stayPerNightKrw: d.stayPerNightKrw,
    foodTier: d.foodTier,
    refundMethod: d.refundMethod,
    basket: d.basket,
    checkedItems: d.checkedItems,
    customRate100Jpy: d.customRate100Jpy,
  };
}

export function encodeSharedState(state: YenFitSharedState): string {
  try {
    // Strip Korean day labels from URL payload to shrink KakaoTalk share URL length (~25% smaller!)
    const compact: YenFitSharedState = {
      ...state,
      dayPlans: state.dayPlans.map((p) => ({
        day: p.day,
        spots: p.spots,
        attractions: p.attractions,
      })),
    };
    return LZString.compressToEncodedURIComponent(JSON.stringify(compact));
  } catch {
    return "";
  }
}

export function decodeSharedState(encoded: string): YenFitSharedState | null {
  try {
    // Sprint 1 C-3 fix: enforce length cap & strict Zod validation against malformed/malicious URL payloads
    if (!encoded || encoded.length > MAX_ENCODED_LENGTH) return null;
    const raw = LZString.decompressFromEncodedURIComponent(encoded);
    if (!raw || raw.length > MAX_DECOMPRESSED_LENGTH) return null;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeParsedState(parsed);
  } catch {
    return null;
  }
}

export function loadLocalState(): YenFitSharedState {
  if (typeof window === "undefined") return DEFAULT_SHARED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_DECOMPRESSED_LENGTH)
      return DEFAULT_SHARED_STATE;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeParsedState(parsed) ?? DEFAULT_SHARED_STATE;
  } catch {
    return DEFAULT_SHARED_STATE;
  }
}

export function saveLocalState(state: YenFitSharedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or in-app browser restrictions gracefully
  }
}

export function detectInAppBrowser(): "kakao" | "naver" | "instagram" | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("kakaotalk")) return "kakao";
  if (ua.includes("naver")) return "naver";
  if (ua.includes("instagram") || ua.includes("fban")) return "instagram";
  return null;
}

export function trackAffiliateClick(params: {
  partner: string;
  refId: string;
  source: string;
}): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
  };
  if (typeof w.gtag === "function") {
    w.gtag("event", "affiliate_click", {
      partner: params.partner,
      ref_id: params.refId,
      source: params.source,
    });
  }
}
