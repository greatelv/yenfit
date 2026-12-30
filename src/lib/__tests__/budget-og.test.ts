import LZString from "lz-string";
import { describe, expect, it } from "vitest";
import {
  buildBudgetMetadata,
  DEFAULT_BUDGET_DESCRIPTION,
  DEFAULT_BUDGET_TITLE,
} from "../budget-og";

describe("buildBudgetMetadata (Vercel dynamic OG & security hardening)", () => {
  it("returns default metadata when no shared state is provided", () => {
    const meta = buildBudgetMetadata(undefined);
    expect(meta.title).toBe(DEFAULT_BUDGET_TITLE);
    expect(meta.description).toBe(DEFAULT_BUDGET_DESCRIPTION);
  });

  it("generates dynamic KakaoTalk OG tags for valid shared Tokyo/Fukuoka itineraries", () => {
    const encoded = LZString.compressToEncodedURIComponent(
      JSON.stringify({
        city: "tokyo",
        days: 5,
        adults: 3,
        baseZoneId: "shinjuku",
        basket: [
          { slug: "suntory-kakubin-700", qty: 2 },
          { slug: "royce-nama-chocolate", qty: 3 },
        ],
      })
    );

    const meta = buildBudgetMetadata(encoded);
    expect(meta.title).toBe(
      "도쿄 4박5일(신주쿠 · 3인) 여행 총예산 & 쇼핑 리스트"
    );
    expect(meta.description).toContain("5품목");
    expect(meta.openGraph?.title).toContain("도쿄 4박5일(신주쿠 · 3인)");
  });

  it("blocks OG phishing text injection and clamps extreme values", () => {
    const encoded = LZString.compressToEncodedURIComponent(
      JSON.stringify({
        city: "해킹사이트무료쿠폰",
        days: 9999,
        adults: -50,
        baseZoneId: "<script>alert(1)</script>",
        basket: [
          { slug: "x", qty: "무료쿠폰지급클릭" },
          { slug: "y", qty: 99999 },
        ],
      })
    );

    const meta = buildBudgetMetadata(encoded);
    expect(String(meta.title)).not.toContain("해킹");
    expect(String(meta.title)).not.toContain("script");
    expect(String(meta.description)).not.toContain("무료쿠폰");
    expect(meta.title).toBe(
      "오사카 13박14일(오사카 · 1인) 여행 총예산 & 쇼핑 리스트"
    );
    expect(meta.description).toContain("99품목");
  });

  it("rejects oversized payloads before decompression", () => {
    const huge = "A".repeat(4097);
    const meta = buildBudgetMetadata(huge);
    expect(meta.title).toBe(DEFAULT_BUDGET_TITLE);
  });
});
