/**
 * Hardened server-side OpenGraph metadata generator for shared KakaoTalk/Naver links (/budget/?s=...).
 * Protects against LZ-string decompression bombs and OG phishing text injection via strict length limits,
 * integer clamping, and city/zone whitelists.
 */

import LZString from "lz-string";
import type { Metadata } from "next";
import { SITE_URL } from "./data";

export const DEFAULT_BUDGET_TITLE =
  "일본 여행 총예산 리포트 (오사카·도쿄·후쿠오카) · 카톡 공유 & 출국 체크리스트";
export const DEFAULT_BUDGET_DESCRIPTION =
  "오사카·도쿄·후쿠오카 교통패스·숙소·식비·2026 사후환급 쇼핑 예산을 한 번에 합산해 회원가입 없이 링크 하나로 동행자와 공유하세요.";

const MAX_ENCODED_LEN = 4096;
const MAX_RAW_LEN = 32768;

const CITY_NAMES: Record<string, string> = {
  osaka: "오사카",
  tokyo: "도쿄",
  fukuoka: "후쿠오카",
};

const ZONE_NAMES: Record<string, string> = {
  namba: "난바",
  umeda: "우메다",
  tennoji: "텐노지",
  kyoto: "교토역",
  shinjuku: "신주쿠",
  ueno: "우에노",
  ginza: "긴자·도쿄역",
  shibuya: "시부야",
  hakata: "하카타",
  tenjin: "텐진",
  nakasu: "나카스",
  yufuin: "유후인",
};

function clampInt(
  val: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(val)));
}

export function buildBudgetMetadata(encoded?: string): Metadata {
  const canonical = `${SITE_URL}/budget/`;
  const defaultMeta: Metadata = {
    title: DEFAULT_BUDGET_TITLE,
    description: DEFAULT_BUDGET_DESCRIPTION,
    alternates: { canonical },
    openGraph: {
      title: DEFAULT_BUDGET_TITLE,
      description: DEFAULT_BUDGET_DESCRIPTION,
      url: canonical,
      images: [{ url: "/og-default.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: DEFAULT_BUDGET_TITLE,
      description: DEFAULT_BUDGET_DESCRIPTION,
      images: ["/og-default.png"],
    },
  };

  if (!encoded || encoded.length > MAX_ENCODED_LEN) {
    return defaultMeta;
  }

  try {
    const raw = LZString.decompressFromEncodedURIComponent(encoded);
    if (!raw || raw.length > MAX_RAW_LEN) return defaultMeta;

    const parsedRaw: unknown = JSON.parse(raw);
    if (!parsedRaw || typeof parsedRaw !== "object" || Array.isArray(parsedRaw)) {
      return defaultMeta;
    }

    const parsed = parsedRaw as {
      city?: unknown;
      days?: unknown;
      adults?: unknown;
      baseZoneId?: unknown;
      basket?: unknown;
    };

    const days = clampInt(parsed.days, 2, 14, 4);
    const nights = Math.max(1, days - 1);
    const adults = clampInt(parsed.adults, 1, 20, 2);

    let basketQty = 0;
    if (Array.isArray(parsed.basket)) {
      for (const item of parsed.basket.slice(0, 200)) {
        if (item && typeof item === "object" && "qty" in item) {
          basketQty += clampInt((item as { qty?: unknown }).qty, 0, 99, 0);
        }
      }
    }

    const cityLabel =
      typeof parsed.city === "string" && parsed.city in CITY_NAMES
        ? CITY_NAMES[parsed.city]
        : "오사카";

    const zoneLabel =
      typeof parsed.baseZoneId === "string" && parsed.baseZoneId in ZONE_NAMES
        ? ZONE_NAMES[parsed.baseZoneId]
        : cityLabel;

    const dynamicTitle = `${cityLabel} ${nights}박${days}일(${zoneLabel} · ${adults}인) 여행 총예산 & 쇼핑 리스트`;
    const dynamicDesc = `교통패스 본전 계산 + 숙소 예산 + 2026 사후환급 쇼핑 ${basketQty}품목 체크리스트를 바로 확인하세요.`;

    return {
      title: dynamicTitle,
      description: dynamicDesc,
      alternates: { canonical },
      openGraph: {
        title: `${dynamicTitle} | 엔핏`,
        description: dynamicDesc,
        url: canonical,
        images: [{ url: "/og-default.png", width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${dynamicTitle} | 엔핏`,
        description: dynamicDesc,
        images: ["/og-default.png"],
      },
    };
  } catch {
    return defaultMeta;
  }
}
