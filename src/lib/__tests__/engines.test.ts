import { describe, expect, it } from "vitest";
import LZString from "lz-string";
import {
  AFFILIATE_REGISTRY,
  FUKUOKA_TRANSIT,
  FX_FALLBACK,
  OSAKA_TRANSIT,
  SHOPPING_CATALOG,
  SUPPORTED_CITIES,
  TOKYO_TRANSIT,
} from "@/lib/data";
import {
  calculateFxScenarios,
  calculateQuickYenSummary,
  getCityStayTripAffiliateId,
  getCityThemeParkAffiliateIds,
  getRecommendedEsimPlan,
} from "@/lib/budget-utils";
import {
  buildCardFilename,
  CARD_HEIGHT,
  CARD_WIDTH,
  exportSummaryCardPng,
  WATERMARK_TEXT,
  wrapTextLines,
} from "@/lib/card-export";
import {
  calculateCityPassRoi,
  calculateOsakaPassRoi,
} from "@/lib/pass-engine";
import { matchCityStayZones, matchOsakaStayZones } from "@/lib/stay-engine";
import {
  calculateBasketSummary,
  compareSingleItem,
} from "@/lib/shopping-engine";
import {
  DEFAULT_SHARED_STATE,
  decodeSharedState,
  encodeSharedState,
} from "@/lib/share-state";

describe("Osaka Pass ROI Engine (2026 — Sprint 1 Hardened)", () => {
  it("recommends ICOCA + Rapi:t discount (not Amazing Pass) on classic Kyoto+USJ itinerary", () => {
    const preset = OSAKA_TRANSIT.presets.find(
      (p) => p.id === "osaka-classic-4d"
    )!;
    const res = calculateOsakaPassRoi({
      days: preset.days,
      baseZoneId: preset.baseZoneId as "namba",
      airportMode: preset.airportMode as "rapit",
      dayPlans: preset.dayPlans,
      jpyToKrw: 9.15,
    });

    expect(res.bestStrategy.id).toBe("icoca-plus-express");
    expect(res.verdictType).toBe("express_only_wins");
    expect(res.amazingPassComparison?.diffVsBestJpy).toBeGreaterThan(0);
    expect(res.hasUsj).toBe(true);
    expect(res.recommendedAffiliateIds).toContain("klook-usj");
    expect(res.recommendedAffiliateIds).toContain("airalo-japan-esim");
  });

  it("recommends Osaka Amazing Pass 2D when Day 1 & Day 2 both pack paid attractions", () => {
    const preset = OSAKA_TRANSIT.presets.find(
      (p) => p.id === "osaka-sightseeing-4d"
    )!;
    const res = calculateOsakaPassRoi({
      days: preset.days,
      baseZoneId: preset.baseZoneId as "namba",
      airportMode: preset.airportMode as "rapit",
      dayPlans: preset.dayPlans,
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("pass_wins");
    expect(res.bestStrategy.passDefinition?.id).toBe("osaka-amazing-2d");
    expect(res.bestStrategy.appliedWindow).toEqual({ startDay: 1, endDay: 2 });
    expect(res.savingsVsBaselineJpy).toBeGreaterThan(3500);
  });

  it("recommends Osaka Amazing Pass 1D when only Day 2 packs paid attractions", () => {
    const res = calculateOsakaPassRoi({
      days: 3,
      baseZoneId: "namba",
      airportMode: "rapit",
      dayPlans: [
        { day: 1, spots: ["namba"], attractions: [] },
        {
          day: 2,
          spots: ["osaka-castle", "umeda", "kaiyukan"],
          attractions: [
            "osaka-castle-tower",
            "umeda-sky",
            "santamaria-cruise",
          ],
        },
        { day: 3, spots: ["namba"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("pass_wins");
    expect(res.bestStrategy.passDefinition?.id).toBe("osaka-amazing-1d");
    expect(res.bestStrategy.appliedWindow).toEqual({ startDay: 2, endDay: 2 });
    expect(res.savingsVsBaselineJpy).toBeGreaterThan(2000);
  });

  it("[C-2] excludes Himeji from JR Kansai Mini Pass 3D while covering Kanku Rapid + Kyoto/Nara/Kobe", () => {
    // Without Himeji: Umeda + Kanku Rapid + Kyoto + Nara + Kobe -> JR Mini Pass 3D wins!
    const validMini = calculateOsakaPassRoi({
      days: 3,
      baseZoneId: "umeda",
      airportMode: "local",
      dayPlans: [
        { day: 1, spots: ["kyoto"], attractions: [] },
        { day: 2, spots: ["nara"], attractions: [] },
        { day: 3, spots: ["kobe"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(validMini.bestStrategy.passDefinition?.id).toBe("jr-kansai-mini-3d");

    // With Himeji: JR Mini Pass must NOT zero out Himeji JR fare!
    const withHimeji = calculateOsakaPassRoi({
      days: 3,
      baseZoneId: "umeda",
      airportMode: "local",
      dayPlans: [
        { day: 1, spots: ["himeji"], attractions: [] },
        { day: 2, spots: ["umeda"], attractions: [] },
        { day: 3, spots: ["umeda"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    const miniStrat = withHimeji.allStrategies.find(
      (s) => s.passDefinition?.id === "jr-kansai-mini-3d"
    );
    if (miniStrat) {
      // Himeji roundtrip (3,040 JPY) must remain in extraTransitJpy
      expect(miniStrat.extraTransitJpy).toBeGreaterThanOrEqual(3040);
    }
  });

  it("[C-1] splits Kyoto base + Rapi:t transfer legs so Kansai Railway Pass does NOT free-ride JR Namba->Kyoto", () => {
    const res = calculateOsakaPassRoi({
      days: 3,
      baseZoneId: "kyoto",
      airportMode: "rapit",
      dayPlans: [
        { day: 1, spots: ["gion", "arashiyama"], attractions: [] },
        { day: 2, spots: ["namba", "kobe", "gion"], attractions: [] },
        { day: 3, spots: ["gion", "nara", "gion"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    // Day 1 arrival legs must have 2 separate legs: kix->namba (airport-nankai) and namba->kyoto (jr)
    const day1Legs = res.dayBreakdowns[0].legs;
    expect(day1Legs[0].network).toBe("airport-nankai");
    expect(day1Legs[1].network).toBe("jr");
    // Kansai Railway Pass 3D must NOT beat ICOCA+express here
    expect(res.bestStrategy.passDefinition?.id).not.toBe("kansai-railway-3d");
  });

  it("[H-1] reorderTip NEVER recommends Osaka-only Amazing Pass for separated suburban days", () => {
    const res = calculateOsakaPassRoi({
      days: 3,
      baseZoneId: "namba",
      airportMode: "rapit",
      dayPlans: [
        {
          day: 1,
          spots: ["gion", "umeda"],
          attractions: ["umeda-sky", "hep-five"],
        },
        { day: 2, spots: ["namba"], attractions: [] },
        {
          day: 3,
          spots: ["nara", "osaka-castle"],
          attractions: ["osaka-castle-tower", "dotonbori-cruise"],
        },
      ],
      jpyToKrw: 9.15,
    });
    if (res.reorderTip) {
      expect(res.reorderTip).not.toContain("주유패스");
    }
  });

  it("[H-2] splits Osaka non-direct 2-hop (kaiyukan -> himeji) so Kansai Railway Pass NEVER free-rides JR Himeji, and Amazing Pass NEVER covers usj -> kaiyukan", () => {
    // 1. kaiyukan <-> himeji non-direct 2-hop must split via umeda into osaka-metro (290) + jr (1,520)
    const himejiRes = calculateOsakaPassRoi({
      days: 2,
      baseZoneId: "namba",
      airportMode: "local",
      dayPlans: [
        { day: 1, spots: ["kaiyukan", "himeji", "kaiyukan"], attractions: [] },
        { day: 2, spots: ["namba"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    const day1Legs = himejiRes.dayBreakdowns[0].legs;
    expect(
      day1Legs.some(
        (l) =>
          l.from === "kaiyukan" &&
          l.to === "umeda" &&
          l.network === "osaka-metro" &&
          l.fareJpy === 290
      )
    ).toBe(true);
    expect(
      day1Legs.some(
        (l) =>
          l.from === "umeda" &&
          l.to === "himeji" &&
          l.network === "jr" &&
          l.fareJpy === 1520
      )
    ).toBe(true);
    expect(
      day1Legs.some(
        (l) =>
          l.from === "himeji" &&
          l.to === "umeda" &&
          l.network === "jr" &&
          l.fareJpy === 1520
      )
    ).toBe(true);

    const krp2d = himejiRes.allStrategies.find(
      (s) => s.passDefinition?.id === "kansai-railway-2d"
    );
    expect(krp2d).toBeDefined();
    // JR Himeji roundtrip (1,520 * 2 = 3,040 JPY) MUST remain uncovered by Kansai Railway Pass 2D
    expect(krp2d!.extraTransitJpy).toBe(3040);

    // 2. usj -> kaiyukan (350 JPY, jr) must NOT be covered by Osaka Amazing Pass 1D
    const usjKaiyukanRes = calculateOsakaPassRoi({
      days: 2,
      baseZoneId: "umeda",
      airportMode: "local",
      dayPlans: [
        {
          day: 1,
          spots: ["osaka-castle", "usj", "kaiyukan"],
          attractions: [
            "osaka-castle-tower",
            "umeda-sky",
            "santamaria-cruise",
          ],
        },
        { day: 2, spots: ["umeda"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    const usjLeg = usjKaiyukanRes.dayBreakdowns[0].legs.find(
      (l) => l.from === "usj" && l.to === "kaiyukan"
    );
    expect(usjLeg).toMatchObject({ network: "jr", fareJpy: 350 });

    const amazing1d = usjKaiyukanRes.allStrategies.find(
      (s) => s.passDefinition?.id === "osaka-amazing-1d"
    );
    expect(amazing1d).toBeDefined();
    expect(amazing1d!.appliedWindow).toEqual({ startDay: 1, endDay: 1 });
    // Uncovered: kix->umeda (1210) + umeda->usj (190) + usj->kaiyukan (350) + day2 umeda (240) + umeda->kix (1210) = 3,200 JPY
    expect(amazing1d!.extraTransitJpy).toBe(3200);
  });
});

describe("Stay Zone Matcher Engine", () => {
  it("picks Umeda for Kyoto + USJ + Kobe + quiet preference", () => {
    const res = matchOsakaStayZones({
      selectedSpots: ["kyoto", "usj", "kobe"],
      companion: "couple",
      budgetTier: "mid",
      priority: "quiet",
    });
    expect(res.topZone.profile.id).toBe("umeda");
    expect(res.topZone.hotels.length).toBeGreaterThanOrEqual(4);
  });

  it("picks Namba for airport + nightlife preference", () => {
    const res = matchOsakaStayZones({
      selectedSpots: ["namba", "osaka-castle"],
      companion: "couple",
      budgetTier: "mid",
      priority: "nightlife",
    });
    expect(res.topZone.profile.id).toBe("namba");
  });

  it("[M-2] handles ['kix'] only input gracefully without returning 0-minute averages", () => {
    const res = matchOsakaStayZones({
      selectedSpots: ["kix"],
      companion: "solo",
      budgetTier: "mid",
      priority: "airport",
    });
    expect(res.topZone.avgTransitMin).toBeGreaterThan(0);
  });
});

describe("Tokyo Pass ROI Engine (2026.03 Revised Fares & Multi-City)", () => {
  it("recommends Tokyo Subway 72h (2,000 JPY) over Suica single on a subway-heavy 3-day city itinerary (including altSubwayFareJpy)", () => {
    const res = calculateCityPassRoi("tokyo", {
      days: 3,
      baseZoneId: "ueno",
      airportMode: "hnd-keikyu",
      dayPlans: [
        { day: 1, spots: ["asakusa", "ginza", "shibuya"], attractions: [] },
        {
          day: 2,
          spots: ["shinjuku", "ikebukuro", "asakusa", "ginza"],
          attractions: [],
        },
        {
          day: 3,
          spots: ["asakusa", "shibuya", "shinjuku"],
          attractions: [],
        },
      ],
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("pass_wins");
    expect(res.bestStrategy.passDefinition?.id).toBe("tokyo-subway-72h");
    expect(res.bestStrategy.appliedWindow).toEqual({ startDay: 1, endDay: 3 });
    expect(res.savingsVsBaselineJpy).toBeGreaterThan(500);
    expect(res.recommendedAffiliateIds).toContain("klook-tokyo-subway-72");
  });

  it("recommends Suica + N'EX roundtrip discount (not Tokyo Subway 72h) on tokyo-classic-4d preset with Odaiba Yurikamome", () => {
    const preset = TOKYO_TRANSIT.presets.find(
      (p) => p.id === "tokyo-classic-4d"
    )!;
    const res = calculateCityPassRoi("tokyo", {
      days: preset.days,
      baseZoneId: preset.baseZoneId,
      airportMode: preset.airportMode,
      dayPlans: preset.dayPlans,
      jpyToKrw: 9.15,
    });

    expect(res.bestStrategy.id).toBe("icoca-plus-express");
    expect(res.verdictType).toBe("express_only_wins");
    // N'EX roundtrip saves 6,660 - 5,200 = 1,460 JPY vs regular one-way fares
    expect(res.savingsVsBaselineJpy).toBe(1460);
    expect(res.benchmarkPassComparison?.diffVsBestJpy).toBeGreaterThan(0);
    expect(res.recommendedAffiliateIds).toContain("klook-nex");
    expect(res.recommendedAffiliateIds).toContain("klook-shibuya-sky");
    expect(res.recommendedAffiliateIds).toContain("klook-teamlab");
  });

  it("recommends Hakone Freepass 2D (7,100 JPY) over single Golden Course tickets (8,340 JPY) on tokyo-hakone-5d", () => {
    const preset = TOKYO_TRANSIT.presets.find(
      (p) => p.id === "tokyo-hakone-5d"
    )!;
    const res = calculateCityPassRoi("tokyo", {
      days: preset.days,
      baseZoneId: preset.baseZoneId,
      airportMode: preset.airportMode,
      dayPlans: preset.dayPlans,
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("pass_wins");
    expect(res.bestStrategy.passDefinition?.id).toBe("hakone-freepass-2d");
    expect(res.bestStrategy.appliedWindow).toEqual({ startDay: 2, endDay: 3 });
    // N'EX roundtrip (1,460 JPY) + Hakone Freepass (8,340 - 7,100 = 1,240 JPY) = 2,700 JPY total saved
    expect(res.savingsVsBaselineJpy).toBe(2700);
    expect(res.recommendedAffiliateIds).toContain("klook-hakone-freepass");
  });

  it("NEVER lets JR Tokunai Pass (23-ward only) zero out Disney (jr-suburb) or Kamakura (Kanagawa altJrFareJpy)", () => {
    const disneyTrip = calculateCityPassRoi("tokyo", {
      days: 2,
      baseZoneId: "shinjuku",
      airportMode: "hnd-keikyu",
      dayPlans: [
        { day: 1, spots: ["disney"], attractions: ["disneyland-1day"] },
        { day: 2, spots: ["shibuya"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    const tokunaiDisney = disneyTrip.allStrategies.find(
      (s) => s.passDefinition?.id === "jr-tokunai-1d"
    );
    expect(tokunaiDisney).toBeDefined();
    // Shinjuku <-> Disney roundtrip (420 * 2 = 840 JPY) + Haneda Keikyu roundtrip (590 * 2 = 1,180 JPY) = 2,020 JPY must NOT be covered
    expect(tokunaiDisney!.extraTransitJpy).toBeGreaterThanOrEqual(840 + 1180);
    expect(disneyTrip.bestStrategy.passDefinition?.id).not.toBe(
      "jr-tokunai-1d"
    );
    expect(disneyTrip.recommendedAffiliateIds).toContain("klook-tokyo-disney");

    // Kamakura from Shinjuku: Enoshima-Kamakura Freepass (1,640 JPY) wins vs 2,200 JPY single,
    // and JR Tokunai MUST NOT abuse altJrFareJpy (1,040 JPY) outside Tokyo 23 wards!
    const kamakuraTrip = calculateCityPassRoi("tokyo", {
      days: 2,
      baseZoneId: "shinjuku",
      airportMode: "hnd-keikyu",
      dayPlans: [
        { day: 1, spots: ["kamakura"], attractions: [] },
        { day: 2, spots: ["shibuya"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(kamakuraTrip.bestStrategy.passDefinition?.id).toBe(
      "enoshima-kamakura-1d"
    );
    const tokunaiKamakura = kamakuraTrip.allStrategies.find(
      (s) => s.passDefinition?.id === "jr-tokunai-1d"
    );
    if (tokunaiKamakura) {
      // Shinjuku <-> Kamakura roundtrip (2,200 JPY) must remain uncovered by JR Tokunai
      expect(tokunaiKamakura.extraTransitJpy).toBeGreaterThanOrEqual(2200);
    }
  });

  it("accurately prices all 5 Tokyo airport transfer modes (Skyliner, N'EX, Access Express, Haneda Keikyu, Haneda Monorail)", () => {
    const baseInput = {
      days: 2,
      baseZoneId: "ueno",
      dayPlans: [
        { day: 1, spots: ["ueno"], attractions: [] },
        { day: 2, spots: ["ueno"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    };

    const skyliner = calculateCityPassRoi("tokyo", {
      ...baseInput,
      airportMode: "skyliner",
    });
    // Skyliner regular (2,580*2 = 5,160) vs digital roundtrip (4,500) = 660 JPY savings
    expect(skyliner.savingsVsBaselineJpy).toBe(660);
    expect(skyliner.bestStrategy.id).toBe("icoca-plus-express");

    const access = calculateCityPassRoi("tokyo", {
      ...baseInput,
      airportMode: "nrt-access",
    });
    // Access Express Ueno roundtrip: 1,240 * 2 = 2,480 + 2 local hops (360) = 2,840 JPY
    expect(access.baselineIcoca.extraTransitJpy).toBe(2840);

    const keikyu = calculateCityPassRoi("tokyo", {
      ...baseInput,
      baseZoneId: "ginza",
      dayPlans: [
        { day: 1, spots: ["ginza"], attractions: [] },
        { day: 2, spots: ["ginza"], attractions: [] },
      ],
      airportMode: "hnd-keikyu",
    });
    // Haneda Keikyu Ginza roundtrip: 540 * 2 = 1,080 + 2 local hops (360) = 1,440 JPY
    expect(keikyu.baselineIcoca.extraTransitJpy).toBe(1440);

    const monorail = calculateCityPassRoi("tokyo", {
      ...baseInput,
      baseZoneId: "ginza",
      dayPlans: [
        { day: 1, spots: ["ginza"], attractions: [] },
        { day: 2, spots: ["ginza"], attractions: [] },
      ],
      airportMode: "hnd-monorail",
    });
    // Haneda Monorail (520 + 160 = 680) * 2 = 1,360 + 2 local hops (360) = 1,720 JPY
    expect(monorail.baselineIcoca.extraTransitJpy).toBe(1720);
  });

  it("[H-2] splits non-Shinjuku shibuya <-> kamakura Odakyu legs via Shinjuku so Enoshima-Kamakura 1D NEVER free-rides Shibuya <-> Shinjuku", () => {
    const shibuyaKamakura = calculateCityPassRoi("tokyo", {
      days: 2,
      baseZoneId: "shibuya",
      airportMode: "hnd-keikyu",
      dayPlans: [
        { day: 1, spots: ["kamakura"], attractions: [] },
        { day: 2, spots: ["shibuya"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    const day1Legs = shibuyaKamakura.dayBreakdowns[0].legs;
    expect(
      day1Legs.some(
        (l) =>
          l.from === "shibuya" &&
          l.to === "shinjuku" &&
          l.network === "jr-tokyo" &&
          l.fareJpy === 160
      )
    ).toBe(true);
    expect(
      day1Legs.some(
        (l) =>
          l.from === "shinjuku" &&
          l.to === "kamakura" &&
          l.network === "odakyu-kamakura" &&
          l.fareJpy === 1100
      )
    ).toBe(true);
    expect(
      day1Legs.some(
        (l) =>
          l.from === "kamakura" &&
          l.to === "shinjuku" &&
          l.network === "odakyu-kamakura" &&
          l.fareJpy === 1100
      )
    ).toBe(true);
    expect(
      day1Legs.some(
        (l) =>
          l.from === "shinjuku" &&
          l.to === "shibuya" &&
          l.network === "jr-tokyo" &&
          l.fareJpy === 160
      )
    ).toBe(true);

    const ekPass = shibuyaKamakura.allStrategies.find(
      (s) => s.passDefinition?.id === "enoshima-kamakura-1d"
    );
    expect(ekPass).toBeDefined();
    // Uncovered: hnd<->shibuya (540*2=1080) + shibuya<->shinjuku (160*2=320) + day2 local (180) = 1,580 JPY
    expect(ekPass!.extraTransitJpy).toBe(1580);

    // Direct JR Yokosuka corridor (ginza <-> kamakura) stays jr-suburb without Shinjuku split
    const ginzaKamakura = calculateCityPassRoi("tokyo", {
      days: 2,
      baseZoneId: "ginza",
      airportMode: "hnd-keikyu",
      dayPlans: [
        { day: 1, spots: ["kamakura"], attractions: [] },
        { day: 2, spots: ["ginza"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(
      ginzaKamakura.dayBreakdowns[0].legs.some(
        (l) =>
          l.from === "ginza" &&
          l.to === "kamakura" &&
          l.network === "jr-suburb" &&
          l.fareJpy === 1040
      )
    ).toBe(true);
  });
});

describe("Tokyo Stay Zone Matcher Engine", () => {
  it("picks Ginza for Disney + Odaiba + quiet + kids preference", () => {
    const res = matchCityStayZones("tokyo", {
      selectedSpots: ["disney", "odaiba", "ginza"],
      companion: "kids",
      budgetTier: "mid",
      priority: "quiet",
    });
    expect(res.topZone.profile.id).toBe("ginza");
    expect(res.topZone.hotels.length).toBeGreaterThanOrEqual(4);
    expect(res.benchmarkZoneName).toBe("신주쿠");
  });

  it("picks Shinjuku for Hakone + Kamakura + nightlife preference", () => {
    const res = matchCityStayZones("tokyo", {
      selectedSpots: ["hakone", "kamakura", "shibuya"],
      companion: "couple",
      budgetTier: "mid",
      priority: "nightlife",
    });
    expect(res.topZone.profile.id).toBe("shinjuku");
    expect(res.topZone.hotels.length).toBeGreaterThanOrEqual(4);
  });

  it("picks Ueno for budget + airport preference & handles airport-only spots safely", () => {
    const uenoRes = matchCityStayZones("tokyo", {
      selectedSpots: ["asakusa", "ueno", "akihabara"],
      companion: "kids",
      budgetTier: "budget",
      priority: "airport",
    });
    expect(uenoRes.topZone.profile.id).toBe("ueno");

    const airportOnly = matchCityStayZones("tokyo", {
      selectedSpots: ["nrt", "hnd"],
      companion: "solo",
      budgetTier: "mid",
      priority: "airport",
    });
    expect(airportOnly.topZone.avgTransitMin).toBeGreaterThan(0);
  });
});

describe("Fukuoka & Northern Kyushu Pass ROI Engine (2025/2026 Revised)", () => {
  it("recommends no pass (SUGOCA/IC + subway single) on a 2-night 3-day Fukuoka city foodie itinerary", () => {
    const res = calculateCityPassRoi("fukuoka", {
      days: 3,
      baseZoneId: "tenjin",
      airportMode: "subway",
      dayPlans: [
        { day: 1, spots: ["tenjin"], attractions: [] },
        {
          day: 2,
          spots: ["ohori", "momochi"],
          attractions: ["fukuoka-tower"],
        },
        { day: 3, spots: ["dazaifu"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("icoca_wins");
    expect(res.bestStrategy.id).toBe("icoca-baseline");
    expect(res.benchmarkPassComparison?.passId).toBe("fukuoka-subway-1d");
    expect(res.benchmarkPassComparison?.diffVsBestJpy).toBeGreaterThan(0);
    expect(res.verdictSubtext).toContain("640엔");
    expect(res.recommendedAffiliateIds).toContain("klook-fukuoka-tower");
    expect(res.recommendedAffiliateIds).toContain("airalo-japan-esim");
  });

  it("recommends JR North Kyushu 3D Pass (15,000 JPY) on north-kyushu-jr-full-4d (Yufuin + Beppu + Kumamoto + Mojiko)", () => {
    const preset = FUKUOKA_TRANSIT.presets.find(
      (p) => p.id === "north-kyushu-jr-full-4d"
    )!;
    const res = calculateCityPassRoi("fukuoka", {
      days: preset.days,
      baseZoneId: preset.baseZoneId,
      airportMode: preset.airportMode,
      dayPlans: preset.dayPlans,
      jpyToKrw: 9.15,
    });

    expect(res.verdictType).toBe("pass_wins");
    expect(res.bestStrategy.passDefinition?.id).toBe("jr-north-kyushu-3d");
    expect(res.bestStrategy.appliedWindow).toEqual({ startDay: 2, endDay: 4 });
    // Day 1 subway (890) + Day 4 airport subway (260) = 1,150 JPY must remain uncovered by JR Pass
    expect(res.bestStrategy.extraTransitJpy).toBe(1150);
    expect(res.savingsVsBaselineJpy).toBeGreaterThan(15000);
    expect(res.recommendedAffiliateIds).toContain("klook-jr-north-kyushu-3d");
    expect(res.recommendedAffiliateIds).toContain("klook-beppu-hells");
    expect(res.recommendedAffiliateIds).toContain("klook-kumamoto-castle");
  });

  it("recommends SUNQ North Pass (2D non-consecutive & 3D) on bus-centric Yufuin + Beppu + Dazaifu itineraries and compares honestly against highway bus single fares", () => {
    // 1. Parents onsen preset (int-bus + overnight Yufuin ryokan + Beppu):
    // Day 1+2 bus single = 380 + 3,250 + 1,100 + 3,250 = 7,980 JPY < 8,000 JPY (SUNQ 2D),
    // so highway bus single (11,280 JPY) honestly beats SUNQ 2D (11,300 JPY) by 20 JPY!
    const onsenPreset = FUKUOKA_TRANSIT.presets.find(
      (p) => p.id === "fukuoka-parents-onsen-3d"
    )!;
    const onsenRes = calculateCityPassRoi("fukuoka", {
      days: onsenPreset.days,
      baseZoneId: onsenPreset.baseZoneId,
      airportMode: onsenPreset.airportMode,
      dayPlans: onsenPreset.dayPlans,
      jpyToKrw: 9.15,
    });
    expect(onsenRes.verdictType).toBe("icoca_wins");
    expect(onsenRes.bestStrategy.id).toBe("icoca-bus-single");
    expect(onsenRes.bestStrategy.totalJpy).toBe(11280);
    const onsenSunq2d = onsenRes.allStrategies.find(
      (s) => s.passDefinition?.id === "sunq-north-2d"
    );
    expect(onsenSunq2d?.totalJpy).toBe(11300);
    // Overnight Yufuin stay: Day 1 ends at yufuin without a bogus return to hakata
    const day1LastLeg =
      onsenRes.dayBreakdowns[0].legs[onsenRes.dayBreakdowns[0].legs.length - 1];
    expect(day1LastLeg.to).toBe("yufuin");

    // 2. Bus-centric 3-day trip (Dazaifu Tabito + Itoshima + Yufuin + Beppu): SUNQ 3D beats bus single (19,580 vs 12,820)
    const bus3dRes = calculateCityPassRoi("fukuoka", {
      days: 3,
      baseZoneId: "hakata",
      airportMode: "int-bus",
      dayPlans: [
        { day: 1, spots: ["dazaifu", "itoshima"], attractions: [] },
        { day: 2, spots: ["yufuin"], attractions: [] },
        { day: 3, spots: ["beppu"], attractions: ["beppu-hells"] },
      ],
      jpyToKrw: 9.15,
    });
    expect(bus3dRes.verdictType).toBe("pass_wins");
    expect(bus3dRes.bestStrategy.passDefinition?.id).toBe("sunq-north-3d");
    // Savings must be measured against highway bus single (19,580 - 12,820 = 6,760), NOT inflated JR baseline
    expect(bus3dRes.savingsVsBaselineJpy).toBe(6760);
    expect(bus3dRes.recommendedAffiliateIds).toContain("klook-sunq-north-3d");

    // 3. Non-consecutive mobile SUNQ 2D skips Day 2 city-only subway day and covers Day 1 & Day 3!
    const nonConsecRes = calculateCityPassRoi("fukuoka", {
      days: 3,
      baseZoneId: "hakata",
      airportMode: "int-bus",
      dayPlans: [
        { day: 1, spots: ["yufuin"], attractions: [] },
        { day: 2, spots: ["tenjin"], attractions: [] },
        { day: 3, spots: ["beppu"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(nonConsecRes.verdictType).toBe("pass_wins");
    expect(nonConsecRes.bestStrategy.passDefinition?.id).toBe("sunq-north-2d");
    expect(nonConsecRes.bestStrategy.appliedDays).toEqual([1, 3]);
    expect(nonConsecRes.bestStrategy.subtitle).toContain("비연속");
    // Savings measured against bus single (14,060 - 8,420 = 5,640), NOT inflated JR baseline
    expect(nonConsecRes.savingsVsBaselineJpy).toBe(5640);
  });

  it("[H-2] lets Fukuoka highway bus single (6,500 JPY roundtrip) beat SUNQ North 2D (8,000 JPY) on a Hakata + Yufuin-only day trip", () => {
    // 1-night 2-day trip with Yufuin day trip only
    const yufuin2d = calculateCityPassRoi("fukuoka", {
      days: 2,
      baseZoneId: "hakata",
      airportMode: "subway",
      dayPlans: [
        { day: 1, spots: ["yufuin"], attractions: [] },
        { day: 2, spots: ["hakata"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });

    expect(yufuin2d.verdictType).toBe("icoca_wins");
    expect(yufuin2d.bestStrategy.id).toBe("icoca-bus-single");
    // Yufuin highway bus roundtrip (3,250*2 = 6,500) + airport subway (260*2 = 520) + Day 2 local (210) = 7,230 JPY
    expect(yufuin2d.bestStrategy.totalJpy).toBe(7230);
    const sunq2d = yufuin2d.allStrategies.find(
      (s) => s.passDefinition?.id === "sunq-north-2d"
    );
    expect(sunq2d).toBeDefined();
    // SUNQ 2D (8,000) + airport subway (520) + Day 2 local (210) = 8,730 JPY -> loses by 1,500 JPY!
    expect(sunq2d!.totalJpy).toBe(8730);
    expect(sunq2d!.totalJpy - yufuin2d.bestStrategy.totalJpy).toBe(1500);
    expect(sunq2d!.diffVsBaselineJpy).toBe(1500);
    expect(yufuin2d.recommendedAffiliateIds).toContain("klook-yufuin-daytour");

    // 2-night 3-day trip with Yufuin on 1 day only
    const yufuin3d = calculateCityPassRoi("fukuoka", {
      days: 3,
      baseZoneId: "hakata",
      airportMode: "subway",
      dayPlans: [
        { day: 1, spots: ["hakata"], attractions: [] },
        { day: 2, spots: ["yufuin"], attractions: [] },
        { day: 3, spots: ["hakata"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(yufuin3d.verdictType).toBe("icoca_wins");
    expect(yufuin3d.bestStrategy.id).toBe("icoca-bus-single");
    expect(yufuin3d.bestStrategy.totalJpy).toBe(7440);
    const sunq2d3d = yufuin3d.allStrategies.find(
      (s) => s.passDefinition?.id === "sunq-north-2d"
    );
    expect(sunq2d3d!.totalJpy).toBe(8940);
    expect(sunq2d3d!.totalJpy - yufuin3d.bestStrategy.totalJpy).toBe(1500);
  });

  it("accurately handles Fukuoka Subway 1D (640 JPY contactless cap), Dazaifu-Yanagawa boat coverage, and all 3 airport modes", () => {
    // Heavy subway Day 1 (260 + 210 + 260 + 210 = 940 JPY -> Subway 1D 640 JPY saves 300 JPY)
    const subwayDay = calculateCityPassRoi("fukuoka", {
      days: 2,
      baseZoneId: "tenjin",
      airportMode: "subway",
      dayPlans: [
        { day: 1, spots: ["ohori", "hakata"], attractions: [] },
        { day: 2, spots: ["tenjin"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(subwayDay.verdictType).toBe("pass_wins");
    expect(subwayDay.bestStrategy.passDefinition?.id).toBe("fukuoka-subway-1d");
    expect(subwayDay.savingsVsBaselineJpy).toBe(300);
    expect(subwayDay.verdictSubtext).toContain("컨택리스");

    // Airport mode: yufuin-bus arrives directly at Yufuin (3,250 JPY) without double-charging Hakata->Yufuin
    const yufuinDirect = calculateCityPassRoi("fukuoka", {
      days: 2,
      baseZoneId: "hakata",
      airportMode: "yufuin-bus",
      dayPlans: [
        { day: 1, spots: ["yufuin"], attractions: [] },
        { day: 2, spots: ["yufuin", "beppu"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    expect(yufuinDirect.dayBreakdowns[0].legs).toHaveLength(1);
    expect(yufuinDirect.dayBreakdowns[0].legs[0]).toMatchObject({
      from: "fuk",
      to: "yufuin",
      fareJpy: 3250,
      network: "kyushu-bus",
    });

    // Dazaifu-Yanagawa 2D covers Nishitetsu private-kyushu & yanagawa-boat without double-charging boat
    const dazaifuBoat = calculateCityPassRoi("fukuoka", {
      days: 2,
      baseZoneId: "tenjin",
      airportMode: "subway",
      dayPlans: [
        { day: 1, spots: ["dazaifu"], attractions: ["yanagawa-boat"] },
        { day: 2, spots: ["tenjin"], attractions: [] },
      ],
      jpyToKrw: 9.15,
    });
    const dyStrat = dazaifuBoat.allStrategies.find(
      (s) => s.passDefinition?.id === "dazaifu-yanagawa-2d"
    );
    expect(dyStrat).toBeDefined();
    expect(dyStrat!.attractionCostJpy).toBe(0);
  });
});

describe("Fukuoka & Northern Kyushu Stay Zone Matcher Engine", () => {
  it("picks Hakata for Northern Kyushu JR hub + airport priority, Yufuin for parents onsen ryokan, Tenjin for shopping+Dazaifu, and Nakasu for urban onsen midpoint", () => {
    const hakataRes = matchCityStayZones("fukuoka", {
      selectedSpots: ["yufuin", "kumamoto", "hakata"],
      companion: "kids",
      budgetTier: "mid",
      priority: "airport",
    });
    expect(hakataRes.topZone.profile.id).toBe("hakata");
    expect(hakataRes.topZone.hotels.length).toBeGreaterThanOrEqual(4);
    expect(hakataRes.benchmarkZoneName).toBe("하카타");

    const yufuinRes = matchCityStayZones("fukuoka", {
      selectedSpots: ["yufuin", "beppu"],
      companion: "parents",
      budgetTier: "premium",
      priority: "onsen",
    });
    expect(yufuinRes.topZone.profile.id).toBe("yufuin");
    expect(yufuinRes.topZone.hotels.length).toBeGreaterThanOrEqual(4);

    const tenjinRes = matchCityStayZones("fukuoka", {
      selectedSpots: ["tenjin", "dazaifu", "ohori", "momochi"],
      companion: "couple",
      budgetTier: "mid",
      priority: "nightlife",
    });
    expect(tenjinRes.topZone.profile.id).toBe("tenjin");

    const nakasuRes = matchCityStayZones("fukuoka", {
      selectedSpots: ["hakata", "tenjin", "nakasu"],
      companion: "couple",
      budgetTier: "mid",
      priority: "onsen",
    });
    expect(nakasuRes.topZone.profile.id).toBe("nakasu");

    const airportOnly = matchCityStayZones("fukuoka", {
      selectedSpots: ["fuk"],
      companion: "solo",
      budgetTier: "mid",
      priority: "airport",
    });
    expect(airportOnly.topZone.avgTransitMin).toBeGreaterThan(0);
  });
});

describe("2026.11 Japan New Refund Method & Korea Customs Engine (Hardened)", () => {
  const catalogMap = new Map(SHOPPING_CATALOG.items.map((i) => [i.slug, i]));

  it("separates 8% food vs 10% drugstore and triggers refund at >= 5,000 JPY tax-excluded", () => {
    const cabagin = catalogMap.get("donki-cabagin-300")!;
    const ichiran = catalogMap.get("ichiran-ramen-5pack")!;

    const below = calculateBasketSummary(
      [
        { slug: cabagin.slug, qty: 1 },
        { slug: ichiran.slug, qty: 1 },
      ],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(below.isTaxFreeQualified).toBe(false);
    expect(below.netRefundJpy).toBe(0);

    const above = calculateBasketSummary(
      [
        { slug: cabagin.slug, qty: 2 },
        { slug: ichiran.slug, qty: 1 },
      ],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(above.isTaxFreeQualified).toBe(true);
    expect(above.netRefundJpy).toBeGreaterThan(500);
  });

  it("[H-3] avoids per-item rounding drift at the 5,000 JPY tax-free boundary", () => {
    // 200 x ¥27 @ 10% = ¥5,400 tax-included -> actual tax-excluded = floor(5400/1.1) = ¥4,909 (< 5,000!)
    const cabagin = catalogMap.get("donki-cabagin-300")!;
    const res = calculateBasketSummary(
      [
        { slug: cabagin.slug, qty: 99, customJpTaxIncludedJpy: 27 },
        { slug: "salonpas-140", qty: 99, customJpTaxIncludedJpy: 27 },
      ],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    // 198 * 27 = 5346 -> floor(5346 / 1.1) = 4860 < 5000
    expect(res.isTaxFreeQualified).toBe(false);
    expect(res.netRefundJpy).toBe(0);
  });

  it("[H-3] catches exact unrounded $800.40 and $400.40 customs limit breaches & ignores NaN qty", () => {
    // Construct FX where jpyToUsd = 0.01 (100 JPY = $1)
    const testFx = { ...FX_FALLBACK, jpyToUsd: 0.01, jpyToKrw: 14, usdToKrw: 1400 };
    // Tax-excluded = 80,040 JPY -> $800.40 (> $800!) -> tax-included @10% = 88,044 JPY
    const overGeneral = calculateBasketSummary(
      [
        { slug: "porter-tanker-shoulder-s", qty: 1, customJpTaxIncludedJpy: 88044 },
        { slug: "donki-cabagin-300", qty: Number.NaN },
      ],
      catalogMap,
      testFx,
      "card"
    );
    expect(overGeneral.customs.isGeneralOverLimit).toBe(true);
    expect(overGeneral.customs.generalGoodsUsd).toBe(801);
    expect(Number.isNaN(overGeneral.netFinalCostKrw)).toBe(false);

    // Alcohol $400.40 (> $400!)
    const overAlcohol = calculateBasketSummary(
      [{ slug: "suntory-hibiki-harmony-700", qty: 1, customJpTaxIncludedJpy: 44044 }],
      catalogMap,
      testFx,
      "card"
    );
    expect(overAlcohol.customs.isAlcoholOverLimit).toBe(true);
    expect(overAlcohol.customs.alcoholUsd).toBe(401);
  });

  it("enforces Korea 2026 alcohol limit (2L & $400 with NO bottle count cap)", () => {
    const fourHalfLiters = calculateBasketSummary(
      [{ slug: "nikka-from-the-barrel-500", qty: 4 }],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(fourHalfLiters.customs.alcoholMl).toBe(2000);
    expect(fourHalfLiters.customs.isAlcoholOverLimit).toBe(false);

    const fiveHalfLiters = calculateBasketSummary(
      [{ slug: "nikka-from-the-barrel-500", qty: 5 }],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(fiveHalfLiters.customs.isAlcoholOverLimit).toBe(true);
  });

  it("[C-5 & M-3] blocks Korea-prohibited narcotics & properly recommends high-discount low-price snacks", () => {
    const eve = catalogMap.get("eve-quick-dx-40")!;
    expect(compareSingleItem(eve, FX_FALLBACK, "card").verdict).toBe("prohibited");

    const alfort = catalogMap.get("bourbon-alfort-mini")!;
    expect(compareSingleItem(alfort, FX_FALLBACK, "card").verdict).toBe("buy_japan");

    const cupNoodle = catalogMap.get("nissin-cup-noodle-seafood")!;
    expect(compareSingleItem(cupNoodle, FX_FALLBACK, "card").verdict).toBe("buy_korea");
  });

  it("[Sprint 5] enforces independent 5,000 JPY receipts per storeChannel & instant airport duty-free", () => {
    // 2x Cabagin (donki-drug, 3,760 JPY excl < 5,000) + 1x Shiro 40ml (department, 3,800 JPY excl < 5,000)
    // Combined would be 7,560 JPY, but SEPARATE stores -> NEITHER qualifies!
    const splitUnqualified = calculateBasketSummary(
      [
        { slug: "donki-cabagin-300", qty: 2 },
        { slug: "shiro-savon-edp-40ml", qty: 1 },
      ],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(splitUnqualified.channelBreakdowns.length).toBe(2);
    expect(splitUnqualified.isTaxFreeQualified).toBe(false);
    expect(splitUnqualified.netRefundJpy).toBe(0);

    // Airport Duty-Free (Royce 800 JPY) qualifies immediately without 5,000 JPY threshold!
    const airportDf = calculateBasketSummary(
      [{ slug: "royce-nama-chocolate-au-lait", qty: 1 }],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(airportDf.channelBreakdowns[0].isInstantDutyFree).toBe(true);
    expect(airportDf.channelBreakdowns[0].isQualified).toBe(true);
    expect(airportDf.totalUpfrontPayJpy).toBe(800);

    // Yamazaki 18 (700ml, $572 > $400) triggers alcohol limit warning despite <= 2L!
    const yamazaki18 = calculateBasketSummary(
      [{ slug: "suntory-yamazaki-18-700", qty: 1 }],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(yamazaki18.customs.alcoholMl).toBe(700);
    expect(yamazaki18.customs.isAlcoholOverLimit).toBe(true);

    // Le Labo 50ml + Diptyque 75ml = 125mL > 100mL triggers perfume warning!
    const perfumeOver = calculateBasketSummary(
      [
        { slug: "le-labo-another-13-50ml", qty: 1 },
        { slug: "diptyque-doson-edp-75ml", qty: 1 },
      ],
      catalogMap,
      FX_FALLBACK,
      "card"
    );
    expect(perfumeOver.customs.perfumeMl).toBe(125);
    expect(perfumeOver.customs.isPerfumeOverLimit).toBe(true);
  });
});

describe("URL Compressed Share State (Hardened)", () => {
  it("encodes and decodes full plan cleanly", () => {
    const encoded = encodeSharedState(DEFAULT_SHARED_STATE);
    const decoded = decodeSharedState(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.days).toBe(DEFAULT_SHARED_STATE.days);
    expect(decoded?.basket).toEqual(DEFAULT_SHARED_STATE.basket);
  });

  it("[C-3] rejects malformed, out-of-bounds, and DoS ?s= payloads safely", () => {
    const evilPayloads = [
      { v: 1, days: 4, foodTier: "evil" },
      { v: 1, days: 4, refundMethod: "evil" },
      { v: 1, days: 999999, adults: 2 },
      { v: 1, days: 4, adults: "hack" },
      { v: 1, days: 4, dayPlans: "oops" },
      { v: 1, days: 4, checkedItems: null },
    ];
    for (const bad of evilPayloads) {
      const enc = LZString.compressToEncodedURIComponent(JSON.stringify(bad));
      expect(decodeSharedState(enc)).toBeNull();
    }
    // Over-length encoded string rejected
    expect(decodeSharedState("a".repeat(9000))).toBeNull();
  });
});

describe("Sprint 6 & 7: FX Scenarios, D-Day Booking Timeline, Floating Yen Calc & PNG Card Export", () => {
  it("computes low (850), today, and high (1,050) FX budget scenarios accurately", () => {
    const scenarios = calculateFxScenarios(650000, 1300000, 9.15);
    expect(scenarios).toHaveLength(3);
    expect(scenarios[0].id).toBe("low");
    expect(scenarios[0].rate100).toBe(850);
    expect(scenarios[0].perPersonKrw).toBeLessThan(650000);
    expect(scenarios[0].diffPerPersonKrw).toBeLessThan(0);

    expect(scenarios[1].id).toBe("today");
    expect(scenarios[1].rate100).toBe(915);
    expect(scenarios[1].perPersonKrw).toBe(650000);
    expect(scenarios[1].diffPerPersonKrw).toBe(0);

    expect(scenarios[2].id).toBe("high");
    expect(scenarios[2].rate100).toBe(1050);
    expect(scenarios[2].perPersonKrw).toBeGreaterThan(650000);
    expect(scenarios[2].diffPerPersonKrw).toBeGreaterThan(0);
  });

  it("recommends day-tiered eSIM plans (2~3d -> 3GB, 4~5d -> 5GB, 6d+ -> 10GB)", () => {
    expect(getRecommendedEsimPlan(2).dataTier).toBe("3GB");
    expect(getRecommendedEsimPlan(3).dataTier).toBe("3GB");
    expect(getRecommendedEsimPlan(4).dataTier).toBe("5GB");
    expect(getRecommendedEsimPlan(5).dataTier).toBe("5GB");
    expect(getRecommendedEsimPlan(6).dataTier).toBe("10GB");
    expect(getRecommendedEsimPlan(9).dataTier).toBe("10GB");
  });

  it("maps every supported city's D-30 Trip.com stay and D-14 theme park IDs to valid affiliate entries", () => {
    for (const city of SUPPORTED_CITIES) {
      const stayRef = getCityStayTripAffiliateId(city, "unknown-fallback");
      expect(AFFILIATE_REGISTRY.items[stayRef]).toBeDefined();
      expect(AFFILIATE_REGISTRY.items[stayRef].provider).toBe("trip");

      const themeRefs = getCityThemeParkAffiliateIds(city);
      expect(themeRefs.length).toBeGreaterThan(0);
      for (const ref of themeRefs) {
        expect(AFFILIATE_REGISTRY.items[ref]).toBeDefined();
      }
    }
    expect(getCityStayTripAffiliateId("osaka", "umeda")).toBe(
      "trip-osaka-umeda"
    );
    expect(getCityStayTripAffiliateId("tokyo", "ginza")).toBe(
      "trip-tokyo-ginza"
    );
    expect(getCityStayTripAffiliateId("fukuoka", "yufuin")).toBe(
      "trip-fukuoka-yufuin"
    );
  });

  it("calculates FloatingYenCalc 10%/8% tax, TravelWallet vs +1.5% card, and 5,000 JPY threshold cleanly", () => {
    // ¥5,500 @ 10% -> tax-excluded exactly ¥5,000 -> qualified!
    const qualified10 = calculateQuickYenSummary(5500, 0.1, 9.15);
    expect(qualified10.taxExcludedJpy).toBe(5000);
    expect(qualified10.taxAmountJpy).toBe(500);
    expect(qualified10.isTaxFreeQualified).toBe(true);
    expect(qualified10.shortfallForTaxFreeJpy).toBe(0);
    expect(qualified10.actualRefundJpy).toBe(500);
    expect(qualified10.upfrontNormalCardKrw).toBeGreaterThan(
      qualified10.upfrontTravelWalletKrw
    );

    // ¥5,399 @ 8% food -> floor(5399 / 1.08) = 4,999 -> NOT qualified (1 JPY short!)
    const belowFood8 = calculateQuickYenSummary(5399, 0.08, 9.15);
    expect(belowFood8.taxExcludedJpy).toBe(4999);
    expect(belowFood8.isTaxFreeQualified).toBe(false);
    expect(belowFood8.shortfallForTaxFreeJpy).toBe(1);
    expect(belowFood8.actualRefundJpy).toBe(0);
    expect(belowFood8.refundIfQualifiedJpy).toBe(400);

    // ¥5,400 @ 8% food -> floor(5400 / 1.08) = 5,000 -> qualified!
    const qualifiedFood8 = calculateQuickYenSummary(5400, 0.08, 9.15);
    expect(qualifiedFood8.taxExcludedJpy).toBe(5000);
    expect(qualifiedFood8.isTaxFreeQualified).toBe(true);
    expect(qualifiedFood8.actualRefundJpy).toBe(400);
  });

  it("enforces 1080x1350 card export specs, wrapping, filename sanitation, and SSR safety", async () => {
    expect(CARD_WIDTH).toBe(1080);
    expect(CARD_HEIGHT).toBe(1350);
    expect(WATERMARK_TEXT).toBe("yenfit.kr · 일본 여행·쇼핑 30초 손익 계산기");
    expect(buildCardFilename("YenFit Pass Osaka!!")).toMatch(
      /^yenfit-pass-osaka-\d{8}\.png$/
    );

    const wrapped = wrapTextLines((s) => s.length * 10, "오사카 주유패스 2일권 본전 판정 결과 요약 테스트", 120, 2);
    expect(wrapped.length).toBe(2);
    expect(wrapped[1].endsWith("…")).toBe(true);

    // Safely returns false in Node (no DOM document) without throwing
    const ok = await exportSummaryCardPng({
      badge: "테스트",
      title: "테스트 제목",
      highlightNumber: "100,000원",
      subline: "서브라인",
      rows: [{ label: "항목", value: "값" }],
      footerNote: "푸터",
    });
    expect(ok).toBe(false);
  });
});
