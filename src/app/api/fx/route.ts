/**
 * Vercel Serverless Function (Next.js App Router): GET /api/fx/
 * Fetches live JPY -> KRW, USD rates from Frankfurter API v2 (free, MIT/commercial allowed, no API key)
 * with 5s timeout, 12h Vercel CDN cache on success, and short 5m cache on fallback so transient errors never poison Edge cache.
 */

import { metric } from "@vercel/functions";
import { FX_FALLBACK } from "@/lib/data";

export const dynamic = "force-dynamic";

interface FrankfurterV2RateItem {
  date: string;
  base: string;
  quote: string;
  rate: number;
}

const OK_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control":
    "public, max-age=3600, s-maxage=43200, stale-while-revalidate=86400",
};

const FALLBACK_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=60, s-maxage=300",
};

export async function GET(): Promise<Response> {
  const startedAt = performance.now();
  let outcome: "success" | "http_error" | "invalid_payload" | "error" =
    "success";

  try {
    const res = await fetch(
      "https://api.frankfurter.dev/v2/rates?base=JPY&quotes=KRW,USD",
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      outcome = "http_error";
      return new Response(JSON.stringify(FX_FALLBACK), {
        status: 200,
        headers: FALLBACK_HEADERS,
      });
    }

    const data = (await res.json()) as FrankfurterV2RateItem[];
    const krwRow = Array.isArray(data)
      ? data.find((r) => r.quote === "KRW")
      : undefined;
    const usdRow = Array.isArray(data)
      ? data.find((r) => r.quote === "USD")
      : undefined;

    if (!krwRow || !usdRow || krwRow.rate <= 0 || usdRow.rate <= 0) {
      outcome = "invalid_payload";
      return new Response(JSON.stringify(FX_FALLBACK), {
        status: 200,
        headers: FALLBACK_HEADERS,
      });
    }

    const payload = {
      jpyToKrw: Number(krwRow.rate.toFixed(4)),
      jpyToUsd: Number(usdRow.rate.toFixed(6)),
      usdToKrw: Math.round(krwRow.rate / usdRow.rate),
      updatedAt: krwRow.date,
      source: "Frankfurter (ECB 참조 환율)",
      isFallback: false,
    };

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: OK_HEADERS,
    });
  } catch {
    outcome = "error";
    return new Response(JSON.stringify(FX_FALLBACK), {
      status: 200,
      headers: FALLBACK_HEADERS,
    });
  } finally {
    metric("fx.fetch", 1, { outcome });
    metric("fx.duration_ms", performance.now() - startedAt, { outcome });
  }
}
