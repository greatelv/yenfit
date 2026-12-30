import {
  getCityConfig,
  getCityTransit,
  type CityConfig,
  type SupportedCityId,
} from "./data";
import type {
  Attraction,
  CityTransitData,
  FareEdge,
  PassDefinition,
  TransitNetwork,
  TransitZone,
} from "./schemas";

export interface DayPlanInput {
  day: number;
  label?: string;
  spots: string[];
  attractions: string[];
}

export interface PassCalcInput {
  days: number;
  baseZoneId: string;
  airportMode: string;
  dayPlans: DayPlanInput[];
  jpyToKrw: number;
}

export interface TripLeg {
  day: number;
  from: string;
  to: string;
  fareJpy: number;
  minutes: number;
  network: TransitNetwork;
  altJrFareJpy?: number;
  altSubwayFareJpy?: number;
  altBusFareJpy?: number;
  isAirportTransfer?: boolean;
  expressKind?: "rapit" | "haruka" | "skyliner" | "nex" | "local";
  note?: string;
}

export interface EvaluatedStrategy {
  id: string;
  title: string;
  subtitle: string;
  totalJpy: number;
  totalKrw: number;
  passCostJpy: number;
  extraTransitJpy: number;
  attractionCostJpy: number;
  diffVsBaselineJpy: number;
  diffVsBaselineKrw: number;
  appliedWindow?: { startDay: number; endDay: number };
  appliedDays?: number[];
  passDefinition?: PassDefinition;
  affiliateIds: string[];
  pros: string[];
  caveat?: string;
}

export interface DayBreakdown {
  day: number;
  label: string;
  legs: TripLeg[];
  transitJpy: number;
  attractionsJpy: number;
  totalMinutes: number;
}

export interface BenchmarkPassComparison {
  passId: string;
  passName: string;
  passPriceJpy: number;
  passCostJpy: number;
  diffVsBestJpy: number;
  note: string;
}

export interface PassCalcResult {
  cityId: SupportedCityId;
  baselineIcoca: EvaluatedStrategy;
  bestStrategy: EvaluatedStrategy;
  allStrategies: EvaluatedStrategy[];
  dayBreakdowns: DayBreakdown[];
  verdictType: "pass_wins" | "express_only_wins" | "icoca_wins";
  verdictHeadline: string;
  verdictSubtext: string;
  savingsVsBaselineJpy: number;
  savingsVsBaselineKrw: number;
  amazingPassComparison?: {
    passCostJpy: number;
    diffVsBestJpy: number;
  };
  benchmarkPassComparison?: BenchmarkPassComparison;
  reorderTip?: string;
  recommendedAffiliateIds: string[];
  hasUsj: boolean;
}

interface CityTransitIndex {
  cityId: SupportedCityId;
  transit: CityTransitData;
  config: CityConfig;
  edgeMap: Map<string, FareEdge>;
  attractionMap: Map<string, Attraction>;
  zoneMap: Map<string, TransitZone>;
}

const cityIndexCache = new Map<SupportedCityId, CityTransitIndex>();

function getCityIndex(cityId: SupportedCityId): CityTransitIndex {
  const cached = cityIndexCache.get(cityId);
  if (cached) return cached;

  const transit = getCityTransit(cityId);
  const config = getCityConfig(cityId);
  const edgeMap = new Map<string, FareEdge>();
  for (const edge of transit.fareEdges) {
    edgeMap.set(`${edge.from}:${edge.to}`, edge);
    edgeMap.set(`${edge.to}:${edge.from}`, {
      ...edge,
      from: edge.to,
      to: edge.from,
    });
  }
  const attractionMap = new Map(transit.attractions.map((a) => [a.id, a]));
  const zoneMap = new Map(transit.zones.map((z) => [z.id, z]));

  const index: CityTransitIndex = {
    cityId,
    transit,
    config,
    edgeMap,
    attractionMap,
    zoneMap,
  };
  cityIndexCache.set(cityId, index);
  return index;
}

export function normalizeDayPlans(
  days: number,
  baseZoneId: string,
  dayPlans: DayPlanInput[]
): DayPlanInput[] {
  const safeDays = Math.max(2, Math.min(6, Math.trunc(days)));
  const out: DayPlanInput[] = [];
  for (let d = 1; d <= safeDays; d++) {
    const found = dayPlans.find((p) => p.day === d);
    out.push(
      found
        ? {
            day: d,
            label: found.label ?? `${d}일차`,
            spots: Array.isArray(found.spots) ? found.spots : [],
            attractions: Array.isArray(found.attractions)
              ? found.attractions
              : [],
          }
        : {
            day: d,
            label: `${d}일차`,
            spots: [baseZoneId],
            attractions: [],
          }
    );
  }
  return out;
}

export function lookupFareEdge(
  from: string,
  to: string,
  cityId: SupportedCityId = "osaka"
): FareEdge {
  const { config, edgeMap, zoneMap } = getCityIndex(cityId);

  if (from === to) {
    const z = zoneMap.get(from);
    return {
      from,
      to,
      fareJpy: 0,
      minutes: 0,
      network: z?.primaryNetwork ?? config.defaultLocalNetwork,
    };
  }

  const direct = edgeMap.get(`${from}:${to}`);
  if (direct) return direct;

  const fromRegion = zoneMap.get(from)?.region;
  const toRegion = zoneMap.get(to)?.region;

  // Choose cheaper/faster hub among city's configured transit hubs
  const candidates: FareEdge[] = [];
  for (const hub of config.hubZoneIds) {
    const e1 = edgeMap.get(`${from}:${hub}`);
    const e2 = edgeMap.get(`${hub}:${to}`);
    if (e1 && e2) {
      const sameNet = e1.network === e2.network;
      const hubRegion = zoneMap.get(hub)?.region;
      const allTokyo =
        fromRegion === "tokyo" && hubRegion === "tokyo" && toRegion === "tokyo";

      let combinedNetwork: TransitNetwork;
      if (sameNet) {
        combinedNetwork = e1.network;
      } else if (cityId === "osaka") {
        combinedNetwork =
          e1.network === "jr" && e2.network === "jr" ? "jr" : "private-kansai";
      } else if (cityId === "fukuoka") {
        if (e1.network === "private-kyushu" || e2.network === "private-kyushu") {
          combinedNetwork = "private-kyushu";
        } else if (e1.network === "jr" || e2.network === "jr") {
          combinedNetwork = "jr";
        } else if (e1.network === "kyushu-bus" || e2.network === "kyushu-bus") {
          combinedNetwork = "kyushu-bus";
        } else {
          combinedNetwork = "fukuoka-subway";
        }
      } else if (e1.network === "jr-suburb" || e2.network === "jr-suburb") {
        combinedNetwork = "jr-suburb";
      } else if (e1.network === "yurikamome" || e2.network === "yurikamome") {
        combinedNetwork = "yurikamome";
      } else if (
        e1.network === "odakyu-hakone" ||
        e2.network === "odakyu-hakone"
      ) {
        combinedNetwork = "odakyu-hakone";
      } else if (
        e1.network === "odakyu-kamakura" ||
        e2.network === "odakyu-kamakura"
      ) {
        combinedNetwork = "odakyu-kamakura";
      } else {
        combinedNetwork = "private-tokyo";
      }

      const altJrFareJpy =
        cityId === "osaka" || cityId === "fukuoka"
          ? (e1.network === "jr" || e1.altJrFareJpy !== undefined) &&
            (e2.network === "jr" || e2.altJrFareJpy !== undefined)
            ? (e1.altJrFareJpy ?? e1.fareJpy) + (e2.altJrFareJpy ?? e2.fareJpy)
            : undefined
          : allTokyo &&
              (e1.network === "jr-tokyo" || e1.altJrFareJpy !== undefined) &&
              (e2.network === "jr-tokyo" || e2.altJrFareJpy !== undefined)
            ? (e1.altJrFareJpy ?? e1.fareJpy) + (e2.altJrFareJpy ?? e2.fareJpy)
            : undefined;

      const altSubwayFareJpy =
        allTokyo &&
        (e1.network === "tokyo-subway" || e1.altSubwayFareJpy !== undefined) &&
        (e2.network === "tokyo-subway" || e2.altSubwayFareJpy !== undefined)
          ? (e1.altSubwayFareJpy ?? e1.fareJpy) +
            (e2.altSubwayFareJpy ?? e2.fareJpy)
          : undefined;

      const altBusFareJpy =
        cityId === "fukuoka" &&
        (e1.network === "kyushu-bus" || e1.altBusFareJpy !== undefined) &&
        (e2.network === "kyushu-bus" || e2.altBusFareJpy !== undefined)
          ? (e1.altBusFareJpy ?? e1.fareJpy) +
            (e2.altBusFareJpy ?? e2.fareJpy)
          : undefined;

      const hubLabel = zoneMap.get(hub)?.nameShort ?? hub;
      candidates.push({
        from,
        to,
        fareJpy: e1.fareJpy + e2.fareJpy,
        minutes: e1.minutes + e2.minutes,
        network: combinedNetwork,
        altJrFareJpy,
        altSubwayFareJpy,
        altBusFareJpy,
        note: `${hubLabel} 경유 환승`,
      });
    }
  }
  if (candidates.length > 0) {
    candidates.sort((a, b) => a.fareJpy - b.fareJpy);
    return candidates[0];
  }

  return {
    from,
    to,
    fareJpy: 320,
    minutes: 25,
    network: config.defaultLocalNetwork,
    note: "시내 표준 환승",
  };
}

function getExpressAffiliateForAirportMode(airportMode: string): string | null {
  switch (airportMode) {
    case "rapit":
      return "klook-rapit";
    case "haruka":
      return "klook-haruka";
    case "skyliner":
      return "klook-skyliner";
    case "nex":
      return "klook-nex";
    default:
      return null;
  }
}

/**
 * Returns one or more legs for airport <-> baseZone transfer so non-covered hops
 * are NEVER falsely merged into an airport express leg.
 */
function getAirportTransferLegs(
  cityId: SupportedCityId,
  day: number,
  direction: "arrive" | "depart",
  baseZoneId: string,
  airportMode: string,
  useDiscountedExpress: boolean,
  day1FirstSpot?: string
): TripLeg[] {
  const { transit } = getCityIndex(cityId);
  const ef = transit.expressFares;

  if (cityId === "fukuoka") {
    // 1. Direct highway bus from FUK International Terminal to Yufuin
    if (
      airportMode === "yufuin-bus" &&
      ((direction === "arrive" &&
        (baseZoneId === "yufuin" || day1FirstSpot === "yufuin")) ||
        (direction === "depart" && baseZoneId === "yufuin"))
    ) {
      return [
        {
          day,
          from: direction === "arrive" ? "fuk" : "yufuin",
          to: direction === "arrive" ? "yufuin" : "fuk",
          fareJpy: ef.yufuinHighwayBusOneWayJpy ?? 3250,
          minutes: 100,
          network: "kyushu-bus",
          isAirportTransfer: true,
          expressKind: "local",
          note: "국제선 터미널 10번 승강장 유후인고 직행 고속버스 (산큐패스 커버)",
        },
      ];
    }

    // 2. International terminal direct Nishitetsu bus (or yufuin-bus fallback for city leg)
    if (airportMode === "int-bus" || airportMode === "yufuin-bus") {
      if (baseZoneId === "yufuin") {
        return [
          {
            day,
            from: direction === "arrive" ? "fuk" : "yufuin",
            to: direction === "arrive" ? "yufuin" : "fuk",
            fareJpy: ef.yufuinHighwayBusOneWayJpy ?? 3250,
            minutes: 100,
            network: "kyushu-bus",
            isAirportTransfer: true,
            expressKind: "local",
            note: "국제선 터미널 10번 승강장 유후인고 직행 고속버스 (산큐패스 커버)",
          },
        ];
      }
      if (baseZoneId === "tenjin") {
        return [
          {
            day,
            from: direction === "arrive" ? "fuk" : "tenjin",
            to: direction === "arrive" ? "tenjin" : "fuk",
            fareJpy: ef.airportIntBusToTenjinIcJpy ?? 480,
            minutes: 35,
            network: "kyushu-bus",
            isAirportTransfer: true,
            expressKind: "local",
            note: "국제선 직행 니시테쓰 특급버스 (IC 480엔 · 현금 500엔 · 산큐패스 커버)",
          },
        ];
      }
      const hakataBusLeg: TripLeg = {
        day,
        from: direction === "arrive" ? "fuk" : "hakata",
        to: direction === "arrive" ? "hakata" : "fuk",
        fareJpy: ef.airportIntBusToHakataIcJpy ?? 380,
        minutes: 18,
        network: "kyushu-bus",
        isAirportTransfer: true,
        expressKind: "local",
        note: "국제선 직행 니시테쓰 버스 (IC 380엔 · 현금 400엔 · 산큐패스 커버)",
      };
      if (baseZoneId === "hakata") {
        return [hakataBusLeg];
      }
      const hop =
        direction === "arrive"
          ? lookupFareEdge("hakata", baseZoneId, "fukuoka")
          : lookupFareEdge(baseZoneId, "hakata", "fukuoka");
      const hopLeg: TripLeg = {
        day,
        from: hop.from,
        to: hop.to,
        fareJpy: hop.fareJpy,
        minutes: hop.minutes,
        network: hop.network,
        altJrFareJpy: hop.altJrFareJpy,
        altBusFareJpy: hop.altBusFareJpy,
        note: `공항 직행버스 하카타 연계 (${hop.note ?? hop.network})`,
      };
      return direction === "arrive"
        ? [hakataBusLeg, hopLeg]
        : [hopLeg, hakataBusLeg];
    }

    // 3. Default Fukuoka mode: Fukuoka City Subway Airport Line (260 JPY)
    if (baseZoneId === "yufuin") {
      const subLeg: TripLeg = {
        day,
        from: direction === "arrive" ? "fuk" : "hakata",
        to: direction === "arrive" ? "hakata" : "fuk",
        fareJpy: ef.subwayAirportToHakataJpy ?? 260,
        minutes: 5,
        network: "fukuoka-subway",
        altBusFareJpy: ef.airportIntBusToHakataIcJpy ?? 380,
        isAirportTransfer: true,
        expressKind: "local",
        note: "지하철 공항선 5분·260엔 (국제선→국내선 무료셔틀)",
      };
      const hop =
        direction === "arrive"
          ? lookupFareEdge("hakata", "yufuin", "fukuoka")
          : lookupFareEdge("yufuin", "hakata", "fukuoka");
      const hopLeg: TripLeg = {
        day,
        from: hop.from,
        to: hop.to,
        fareJpy: hop.fareJpy,
        minutes: hop.minutes,
        network: hop.network,
        altJrFareJpy: hop.altJrFareJpy,
        altBusFareJpy: hop.altBusFareJpy,
        note: hop.note,
      };
      return direction === "arrive" ? [subLeg, hopLeg] : [hopLeg, subLeg];
    }

    const from = direction === "arrive" ? "fuk" : baseZoneId;
    const to = direction === "arrive" ? baseZoneId : "fuk";
    const edge = lookupFareEdge(from, to, "fukuoka");
    return [
      {
        day,
        from,
        to,
        fareJpy: edge.fareJpy,
        minutes: edge.minutes,
        network: edge.network,
        altBusFareJpy: edge.altBusFareJpy,
        isAirportTransfer: true,
        expressKind: "local",
        note: edge.note ?? "후쿠오카 시영지하철 공항선",
      },
    ];
  }

  if (cityId === "tokyo") {
    if (airportMode === "skyliner") {
      const roundTripHalf = ef.skylinerDigitalRoundTripJpy
        ? Math.round(ef.skylinerDigitalRoundTripJpy / 2)
        : (ef.skylinerDigitalOneWayJpy ?? 2310);
      const skylinerFare = useDiscountedExpress
        ? roundTripHalf
        : (ef.skylinerRegularOneWayJpy ?? 2580);

      const skylinerLeg: TripLeg = {
        day,
        from: direction === "arrive" ? "nrt" : "ueno",
        to: direction === "arrive" ? "ueno" : "nrt",
        fareJpy: skylinerFare,
        minutes: 41,
        network: "airport-keisei",
        isAirportTransfer: true,
        expressKind: "skyliner",
        note: useDiscountedExpress
          ? "게이세이 스카이라이너 온라인 왕복 할인(편도 환산)"
          : "게이세이 스카이라이너 현장 정가",
      };

      if (baseZoneId === "ueno") {
        return [skylinerLeg];
      }

      const hop =
        direction === "arrive"
          ? lookupFareEdge("ueno", baseZoneId, "tokyo")
          : lookupFareEdge(baseZoneId, "ueno", "tokyo");
      const hopLeg: TripLeg = {
        day,
        from: hop.from,
        to: hop.to,
        fareJpy: hop.fareJpy,
        minutes: hop.minutes,
        network: hop.network,
        altJrFareJpy: hop.altJrFareJpy,
        altSubwayFareJpy: hop.altSubwayFareJpy,
        note: `스카이라이너 연계 환승 (${hop.note ?? hop.network})`,
      };
      return direction === "arrive"
        ? [skylinerLeg, hopLeg]
        : [hopLeg, skylinerLeg];
    }

    if (airportMode === "nex") {
      const regularMap = ef.nexRegularOneWayByZone ?? {};
      const nexHalfRoundTrip = Math.round(
        (ef.nexForeignerRoundTripJpy ?? 5200) / 2
      );
      const nexMinutes: Record<string, number> = {
        ginza: 53,
        shibuya: 74,
        shinjuku: 82,
        ueno: 65,
        ikebukuro: 88,
        yokohama: 88,
      };
      const isDirectNexZone = baseZoneId in nexMinutes;
      const nexTarget = isDirectNexZone ? baseZoneId : "ginza";
      const nexFare = useDiscountedExpress
        ? nexHalfRoundTrip
        : (regularMap[nexTarget] ?? 3330);

      const nexLeg: TripLeg = {
        day,
        from: direction === "arrive" ? "nrt" : nexTarget,
        to: direction === "arrive" ? nexTarget : "nrt",
        fareJpy: nexFare,
        minutes: nexMinutes[nexTarget] ?? 75,
        network: "airport-nex",
        isAirportTransfer: true,
        expressKind: "nex",
        note: useDiscountedExpress
          ? "JR N'EX 외국인 왕복 할인(5,200엔 편도 환산)"
          : "JR N'EX 현장 편도 정가",
      };

      if (isDirectNexZone) {
        return [nexLeg];
      }

      const hop =
        direction === "arrive"
          ? lookupFareEdge("ginza", baseZoneId, "tokyo")
          : lookupFareEdge(baseZoneId, "ginza", "tokyo");
      const hopLeg: TripLeg = {
        day,
        from: hop.from,
        to: hop.to,
        fareJpy: hop.fareJpy,
        minutes: hop.minutes,
        network: hop.network,
        altJrFareJpy: hop.altJrFareJpy,
        altSubwayFareJpy: hop.altSubwayFareJpy,
        note: `N'EX 도쿄역 연계 환승 (${hop.note ?? hop.network})`,
      };
      return direction === "arrive" ? [nexLeg, hopLeg] : [hopLeg, nexLeg];
    }

    if (airportMode === "hnd-keikyu") {
      const from = direction === "arrive" ? "hnd" : baseZoneId;
      const to = direction === "arrive" ? baseZoneId : "hnd";
      const edge = lookupFareEdge(from, to, "tokyo");
      return [
        {
          day,
          from,
          to,
          fareJpy: edge.fareJpy,
          minutes: edge.minutes,
          network: "airport-keikyu",
          isAirportTransfer: true,
          expressKind: "local",
          note: edge.note ?? "하네다 게이큐 공항선",
        },
      ];
    }

    if (airportMode === "hnd-monorail") {
      const from = direction === "arrive" ? "hnd" : baseZoneId;
      const to = direction === "arrive" ? baseZoneId : "hnd";
      if (baseZoneId === "odaiba") {
        const edge = lookupFareEdge(from, to, "tokyo");
        return [
          {
            day,
            from,
            to,
            fareJpy: edge.fareJpy,
            minutes: edge.minutes,
            network: "airport-monorail",
            isAirportTransfer: true,
            expressKind: "local",
            note: edge.note ?? "하네다 도쿄 모노레일 + 린카이선",
          },
        ];
      }
      const monorailBase = ef.hanedaMonorailToHamamatsuchoJpy ?? 520;
      const transferAddByZone: Record<string, { fare: number; min: number }> = {
        ginza: { fare: 160, min: 22 },
        ueno: { fare: 160, min: 28 },
        akihabara: { fare: 170, min: 26 },
        shibuya: { fare: 180, min: 33 },
        shinjuku: { fare: 210, min: 38 },
        ikebukuro: { fare: 210, min: 42 },
        asakusa: { fare: 220, min: 34 },
      };
      const add = transferAddByZone[baseZoneId] ?? { fare: 180, min: 32 };
      return [
        {
          day,
          from,
          to,
          fareJpy: monorailBase + add.fare,
          minutes: add.min,
          network: "airport-monorail",
          isAirportTransfer: true,
          expressKind: "local",
          note: `하네다 도쿄 모노레일(${monorailBase}엔) + 도심 환승`,
        },
      ];
    }

    // Default Tokyo airport mode: nrt-access (Keisei Access Express)
    const from = direction === "arrive" ? "nrt" : baseZoneId;
    const to = direction === "arrive" ? baseZoneId : "nrt";
    const edge = lookupFareEdge(from, to, "tokyo");
    return [
      {
        day,
        from,
        to,
        fareJpy: edge.fareJpy,
        minutes: edge.minutes,
        network: edge.network,
        isAirportTransfer: true,
        expressKind: "local",
        note: edge.note ?? "게이세이 액세스특급(일반)",
      },
    ];
  }

  // Osaka / Kansai airport transfers (KIX)
  const from = direction === "arrive" ? "kix" : baseZoneId;
  const to = direction === "arrive" ? baseZoneId : "kix";
  const baseEdge = lookupFareEdge(from, to, "osaka");

  if (airportMode === "rapit") {
    const rapitFare = useDiscountedExpress
      ? (ef.rapitDigitalOneWayJpy ?? 1410)
      : (ef.rapitRegularOneWayJpy ?? 1670);

    const rapitLeg: TripLeg = {
      day,
      from: direction === "arrive" ? "kix" : "namba",
      to: direction === "arrive" ? "namba" : "kix",
      fareJpy: rapitFare,
      minutes: 38,
      network: "airport-nankai",
      isAirportTransfer: true,
      expressKind: "rapit",
      note: useDiscountedExpress
        ? "난카이 라피트 디지털 할인"
        : "난카이 라피트 현장 정가(2026 개정)",
    };

    if (baseZoneId === "namba") {
      return [rapitLeg];
    }

    const hop =
      direction === "arrive"
        ? lookupFareEdge("namba", baseZoneId, "osaka")
        : lookupFareEdge(baseZoneId, "namba", "osaka");
    const hopLeg: TripLeg = {
      day,
      from: hop.from,
      to: hop.to,
      fareJpy: hop.fareJpy,
      minutes: hop.minutes,
      network: hop.network,
      altJrFareJpy: hop.altJrFareJpy,
      note: `라피트 연계 환승 (${hop.note ?? hop.network})`,
    };
    return direction === "arrive" ? [rapitLeg, hopLeg] : [hopLeg, rapitLeg];
  }

  if (airportMode === "haruka") {
    // Haruka stops at Tennoji, Osaka(Umeda), Shin-Osaka, Kyoto — for Namba, split at Tennoji
    const harukaTarget = baseZoneId === "namba" ? "tennoji" : baseZoneId;
    const regularMap = ef.harukaRegularOneWayByZone;
    const digitalMap = ef.harukaOneWayByZone ?? {};
    const harukaFare = useDiscountedExpress
      ? (digitalMap[harukaTarget] ?? 1900)
      : (regularMap?.[harukaTarget] ?? digitalMap[harukaTarget] ?? 1900);

    const harukaMinutes: Record<string, number> = {
      tennoji: 35,
      umeda: 47,
      kyoto: 75,
    };

    const harukaLeg: TripLeg = {
      day,
      from: direction === "arrive" ? "kix" : harukaTarget,
      to: direction === "arrive" ? harukaTarget : "kix",
      fareJpy: harukaFare,
      minutes: harukaMinutes[harukaTarget] ?? 47,
      network: "airport-jr",
      isAirportTransfer: true,
      expressKind: "haruka",
      note: useDiscountedExpress
        ? "JR 하루카 외국인 할인 편도"
        : "JR 하루카 현장 정가",
    };

    if (baseZoneId !== "namba") {
      return [harukaLeg];
    }

    const hop =
      direction === "arrive"
        ? lookupFareEdge("tennoji", "namba", "osaka")
        : lookupFareEdge("namba", "tennoji", "osaka");
    const hopLeg: TripLeg = {
      day,
      from: hop.from,
      to: hop.to,
      fareJpy: hop.fareJpy,
      minutes: hop.minutes,
      network: hop.network,
      note: "하루카(텐노지) 연계 지하철",
    };
    return direction === "arrive" ? [harukaLeg, hopLeg] : [hopLeg, harukaLeg];
  }

  return [
    {
      day,
      from,
      to,
      fareJpy: baseEdge.fareJpy,
      minutes: baseEdge.minutes,
      network: baseEdge.network,
      isAirportTransfer: true,
      expressKind: "local",
      note: baseEdge.note ?? "일반 공항급행/간쿠쾌속",
    },
  ];
}

function buildPointToPointLegs(
  cityId: SupportedCityId,
  day: number,
  from: string,
  to: string
): TripLeg[] {
  // Split non-Shinjuku <-> Hakone legs into [city hop <-> Shinjuku] + [Shinjuku <-> Hakone]
  // so Odakyu Hakone Freepass (Shinjuku departure) only covers the Shinjuku <-> Hakone segment!
  if (cityId === "tokyo" && from !== "shinjuku" && to === "hakone") {
    const toShinjuku = lookupFareEdge(from, "shinjuku", "tokyo");
    const toHakone = lookupFareEdge("shinjuku", "hakone", "tokyo");
    return [
      {
        day,
        from: toShinjuku.from,
        to: toShinjuku.to,
        fareJpy: toShinjuku.fareJpy,
        minutes: toShinjuku.minutes,
        network: toShinjuku.network,
        altJrFareJpy: toShinjuku.altJrFareJpy,
        altSubwayFareJpy: toShinjuku.altSubwayFareJpy,
        note: toShinjuku.note,
      },
      {
        day,
        from: toHakone.from,
        to: toHakone.to,
        fareJpy: toHakone.fareJpy,
        minutes: toHakone.minutes,
        network: toHakone.network,
        note: toHakone.note,
      },
    ];
  }
  if (cityId === "tokyo" && from === "hakone" && to !== "shinjuku") {
    const fromHakone = lookupFareEdge("hakone", "shinjuku", "tokyo");
    const fromShinjuku = lookupFareEdge("shinjuku", to, "tokyo");
    return [
      {
        day,
        from: fromHakone.from,
        to: fromHakone.to,
        fareJpy: fromHakone.fareJpy,
        minutes: fromHakone.minutes,
        network: fromHakone.network,
        note: fromHakone.note,
      },
      {
        day,
        from: fromShinjuku.from,
        to: fromShinjuku.to,
        fareJpy: fromShinjuku.fareJpy,
        minutes: fromShinjuku.minutes,
        network: fromShinjuku.network,
        altJrFareJpy: fromShinjuku.altJrFareJpy,
        altSubwayFareJpy: fromShinjuku.altSubwayFareJpy,
        note: fromShinjuku.note,
      },
    ];
  }

  // Split non-Shinjuku <-> Kamakura Odakyu legs into [city hop <-> Shinjuku] + [Shinjuku <-> Kamakura]
  // so Enoshima-Kamakura Freepass (Shinjuku departure only) NEVER free-rides city hops like Shibuya <-> Shinjuku!
  if (
    cityId === "tokyo" &&
    from !== "shinjuku" &&
    to !== "shinjuku" &&
    (from === "kamakura" || to === "kamakura")
  ) {
    const resolved = lookupFareEdge(from, to, "tokyo");
    if (resolved.network === "odakyu-kamakura") {
      if (to === "kamakura") {
        const toShinjuku = lookupFareEdge(from, "shinjuku", "tokyo");
        const toKamakura = lookupFareEdge("shinjuku", "kamakura", "tokyo");
        return [
          {
            day,
            from: toShinjuku.from,
            to: toShinjuku.to,
            fareJpy: toShinjuku.fareJpy,
            minutes: toShinjuku.minutes,
            network: toShinjuku.network,
            altJrFareJpy: toShinjuku.altJrFareJpy,
            altSubwayFareJpy: toShinjuku.altSubwayFareJpy,
            note: toShinjuku.note,
          },
          {
            day,
            from: toKamakura.from,
            to: toKamakura.to,
            fareJpy: toKamakura.fareJpy,
            minutes: toKamakura.minutes,
            network: toKamakura.network,
            altJrFareJpy: toKamakura.altJrFareJpy,
            note: toKamakura.note,
          },
        ];
      }
      const fromKamakura = lookupFareEdge("kamakura", "shinjuku", "tokyo");
      const fromShinjuku = lookupFareEdge("shinjuku", to, "tokyo");
      return [
        {
          day,
          from: fromKamakura.from,
          to: fromKamakura.to,
          fareJpy: fromKamakura.fareJpy,
          minutes: fromKamakura.minutes,
          network: fromKamakura.network,
          altJrFareJpy: fromKamakura.altJrFareJpy,
          note: fromKamakura.note,
        },
        {
          day,
          from: fromShinjuku.from,
          to: fromShinjuku.to,
          fareJpy: fromShinjuku.fareJpy,
          minutes: fromShinjuku.minutes,
          network: fromShinjuku.network,
          altJrFareJpy: fromShinjuku.altJrFareJpy,
          altSubwayFareJpy: fromShinjuku.altSubwayFareJpy,
          note: fromShinjuku.note,
        },
      ];
    }
  }

  // For Fukuoka and Osaka, split non-direct 2-hop transfers at the cheapest hub so cross-network
  // hops (e.g., Osaka Metro + JR Himeji, or Nishitetsu private-kyushu + kyushu-bus) are NEVER
  // merged into one network and falsely covered by a single pass.
  if ((cityId === "fukuoka" || cityId === "osaka") && from !== to) {
    const { edgeMap, config } = getCityIndex(cityId);
    const direct = edgeMap.get(`${from}:${to}`);
    if (!direct) {
      let bestPair: [FareEdge, FareEdge] | null = null;
      for (const hub of config.hubZoneIds) {
        const e1 = edgeMap.get(`${from}:${hub}`);
        const e2 = edgeMap.get(`${hub}:${to}`);
        if (e1 && e2) {
          if (
            !bestPair ||
            e1.fareJpy + e2.fareJpy < bestPair[0].fareJpy + bestPair[1].fareJpy
          ) {
            bestPair = [e1, e2];
          }
        }
      }
      if (bestPair) {
        return bestPair.map((e) => ({
          day,
          from: e.from,
          to: e.to,
          fareJpy: e.fareJpy,
          minutes: e.minutes,
          network: e.network,
          altJrFareJpy: e.altJrFareJpy,
          altSubwayFareJpy: e.altSubwayFareJpy,
          altBusFareJpy: e.altBusFareJpy,
          note: e.note,
        }));
      }
    }
  }

  const edge = lookupFareEdge(from, to, cityId);
  return [
    {
      day,
      from: edge.from,
      to: edge.to,
      fareJpy: edge.fareJpy,
      minutes: edge.minutes,
      network: edge.network,
      altJrFareJpy: edge.altJrFareJpy,
      altSubwayFareJpy: edge.altSubwayFareJpy,
      altBusFareJpy: edge.altBusFareJpy,
      note: edge.note,
    },
  ];
}

function buildDayBreakdowns(
  cityId: SupportedCityId,
  input: PassCalcInput,
  normalizedPlans: DayPlanInput[],
  useDiscountedExpress: boolean
): DayBreakdown[] {
  const { config, attractionMap } = getCityIndex(cityId);
  const airportSet = new Set(config.airportZoneIds);
  const breakdowns: DayBreakdown[] = [];
  let overnightZone: string | null = null;

  for (let idx = 0; idx < input.days; idx++) {
    const dayNum = idx + 1;
    const plan = normalizedPlans[idx];
    const legs: TripLeg[] = [];

    const filteredSpots = plan.spots.filter((s) => !airportSet.has(s));

    if (dayNum === 1) {
      legs.push(
        ...getAirportTransferLegs(
          cityId,
          dayNum,
          "arrive",
          input.baseZoneId,
          input.airportMode,
          useDiscountedExpress,
          filteredSpots[0]
        )
      );
    }

    const startedOvernightAt = overnightZone;
    const arrivedDirectlyAtYufuin =
      cityId === "fukuoka" &&
      dayNum === 1 &&
      input.airportMode === "yufuin-bus" &&
      filteredSpots[0] === "yufuin";
    let current = arrivedDirectlyAtYufuin
      ? "yufuin"
      : (overnightZone ?? input.baseZoneId);
    overnightZone = null;

    if (filteredSpots.length === 0) {
      const localNet: TransitNetwork =
        cityId === "osaka" && input.baseZoneId === "kyoto"
          ? "kyoto-subway"
          : config.defaultLocalNetwork;
      legs.push({
        day: dayNum,
        from: input.baseZoneId,
        to: input.baseZoneId,
        fareJpy: 0,
        minutes: 0,
        network: localNet,
        note: "숙소 인근 도보 일정",
      });
    } else {
      for (const spot of filteredSpots) {
        if (spot === current) {
          if (
            filteredSpots.length === 1 &&
            !startedOvernightAt &&
            !arrivedDirectlyAtYufuin
          ) {
            if (cityId === "osaka") {
              const localNet: TransitNetwork =
                input.baseZoneId === "kyoto" ? "kyoto-subway" : "osaka-metro";
              legs.push({
                day: dayNum,
                from: current,
                to: spot,
                fareJpy: input.baseZoneId === "kyoto" ? 230 : 240,
                minutes: 10,
                network: localNet,
                note:
                  input.baseZoneId === "kyoto"
                    ? "교토 시내버스·지하철 1회 기준"
                    : "오사카 시내 지하철 1회 기준",
              });
            } else if (cityId === "fukuoka") {
              if (current === "yufuin") {
                legs.push({
                  day: dayNum,
                  from: current,
                  to: spot,
                  fareJpy: 0,
                  minutes: 0,
                  network: "kyushu-bus",
                  note: "유후인 유노츠보·긴린코 도보 산책",
                });
              } else {
                legs.push({
                  day: dayNum,
                  from: current,
                  to: spot,
                  fareJpy: config.defaultLocalFareJpy,
                  minutes: 6,
                  network: "fukuoka-subway",
                  note: "후쿠오카 시영지하철 1회 기준 (210엔)",
                });
              }
            } else {
              legs.push({
                day: dayNum,
                from: current,
                to: spot,
                fareJpy: config.defaultLocalFareJpy,
                minutes: 10,
                network: config.defaultLocalNetwork,
                altJrFareJpy: 160,
                note: "도쿄 시내 지하철/JR 1회 기준",
              });
            }
          }
          continue;
        }
        legs.push(...buildPointToPointLegs(cityId, dayNum, current, spot));
        current = spot;
      }

      // Check overnight Hakone / Yufuin ryokan stay: when consecutive days share
      // the resort zone, avoid emitting a bogus midnight return and next-morning outbound leg.
      const nextDaySpots =
        idx + 1 < input.days
          ? (normalizedPlans[idx + 1]?.spots ?? []).filter(
              (s) => !airportSet.has(s)
            )
          : [];
      const stayOvernightAtHakone =
        cityId === "tokyo" &&
        current === "hakone" &&
        dayNum < input.days &&
        nextDaySpots[0] === "hakone";
      const stayOvernightAtYufuin =
        cityId === "fukuoka" &&
        current === "yufuin" &&
        dayNum < input.days &&
        nextDaySpots[0] === "yufuin";

      if (stayOvernightAtHakone) {
        overnightZone = "hakone";
      } else if (stayOvernightAtYufuin) {
        overnightZone = "yufuin";
      } else if (current !== input.baseZoneId) {
        if (cityId === "osaka" && dayNum === input.days && current === "rinku") {
          const rinkuToKix = lookupFareEdge("rinku", "kix", "osaka");
          legs.push({
            day: dayNum,
            from: "rinku",
            to: "kix",
            fareJpy: rinkuToKix.fareJpy,
            minutes: rinkuToKix.minutes,
            network: "airport-nankai",
            isAirportTransfer: true,
            expressKind: "local",
            note: "린쿠아울렛 → 간사이공항 직결(1정거장)",
          });
        } else {
          legs.push(
            ...buildPointToPointLegs(cityId, dayNum, current, input.baseZoneId)
          );
        }
      }
    }

    const alreadyDeparted = legs.some(
      (l) => l.isAirportTransfer && airportSet.has(l.to)
    );
    if (dayNum === input.days && !alreadyDeparted) {
      legs.push(
        ...getAirportTransferLegs(
          cityId,
          dayNum,
          "depart",
          input.baseZoneId,
          input.airportMode,
          useDiscountedExpress
        )
      );
    }

    const transitJpy = legs.reduce((sum, l) => sum + l.fareJpy, 0);
    const attractionsJpy = plan.attractions.reduce((sum, attrId) => {
      const attr = attractionMap.get(attrId);
      return sum + (attr ? attr.regularPriceJpy : 0);
    }, 0);
    const totalMinutes = legs.reduce((sum, l) => sum + l.minutes, 0);

    breakdowns.push({
      day: dayNum,
      label: plan.label || `${dayNum}일차`,
      legs,
      transitJpy,
      attractionsJpy,
      totalMinutes,
    });
  }

  return breakdowns;
}

// Oita/Dazaifu highway-bus corridors where bus travel time matches or beats JR from Hakata.
// Shinkansen corridors from Hakata (Kumamoto 38m, Nagasaki 90m) stay JR-only unless the leg
// natively departs on kyushu-bus (e.g. Tenjin Bus Terminal or Kyushu Odan Bus via Yufuin/Beppu).
const SUNQ_ALT_BUS_ZONES = new Set(["yufuin", "beppu", "dazaifu"]);

function isLegCoveredByPass(
  leg: TripLeg,
  pass: PassDefinition,
  zoneMap: Map<string, TransitZone>
): boolean {
  // Enforce excludedZones (e.g., Himeji excluded from JR Kansai Mini Pass)
  if (
    pass.excludedZones &&
    (pass.excludedZones.includes(leg.from) ||
      pass.excludedZones.includes(leg.to))
  ) {
    return false;
  }

  if (leg.isAirportTransfer) {
    if (leg.expressKind === "haruka") {
      return pass.coversAirportExpress === "haruka";
    }
    if (leg.expressKind === "rapit") {
      return pass.coversAirportExpress === "rapit";
    }
    if (leg.expressKind === "skyliner") {
      return pass.coversAirportExpress === "skyliner";
    }
    if (leg.expressKind === "nex") {
      return pass.coversAirportExpress === "nex";
    }
    if (leg.expressKind === "local" && leg.network === "airport-nankai") {
      return (
        pass.coversAirportExpress === "nankai-local" ||
        pass.coveredNetworks.includes("airport-nankai")
      );
    }
    if (leg.expressKind === "local" && leg.network === "airport-jr") {
      return (
        !pass.excludedNetworks.includes("airport-jr") &&
        pass.coveredNetworks.includes("airport-jr")
      );
    }
    if (
      leg.expressKind === "local" &&
      (leg.network === "fukuoka-subway" || leg.network === "kyushu-bus")
    ) {
      return (
        !pass.excludedNetworks.includes(leg.network) &&
        pass.coveredNetworks.includes(leg.network)
      );
    }
    return false;
  }

  const fromRegion = zoneMap.get(leg.from)?.region;
  const toRegion = zoneMap.get(leg.to)?.region;

  // Osaka/Kansai & Fukuoka/Northern Kyushu JR alternative coverage
  if (
    pass.coveredNetworks.includes("jr") &&
    !pass.excludedNetworks.includes("jr") &&
    leg.altJrFareJpy !== undefined
  ) {
    return true;
  }

  // Tokyo 23-ward JR Tokunai alternative coverage (strictly excludes Chiba/Kanagawa/Yamanashi!)
  if (
    pass.coveredNetworks.includes("jr-tokyo") &&
    !pass.excludedNetworks.includes("jr-tokyo") &&
    leg.altJrFareJpy !== undefined &&
    fromRegion === "tokyo" &&
    toRegion === "tokyo"
  ) {
    return true;
  }

  // Tokyo Subway alternative coverage (strictly within Tokyo Metro / Toei zone!)
  if (
    pass.coveredNetworks.includes("tokyo-subway") &&
    !pass.excludedNetworks.includes("tokyo-subway") &&
    leg.altSubwayFareJpy !== undefined &&
    fromRegion === "tokyo" &&
    toRegion === "tokyo"
  ) {
    return true;
  }

  // Fukuoka/Northern Kyushu SUNQ Pass long-distance highway bus coverage
  // Covers intercity bus routes (Yufuin, Beppu, Kumamoto, Nagasaki, Dazaifu)
  // while excluding urban subway and Mojiko/Lalaport JR legs.
  if (
    pass.coveredNetworks.includes("kyushu-bus") &&
    !pass.excludedNetworks.includes("kyushu-bus") &&
    leg.network !== "fukuoka-subway" &&
    leg.altBusFareJpy !== undefined &&
    (SUNQ_ALT_BUS_ZONES.has(leg.from) || SUNQ_ALT_BUS_ZONES.has(leg.to))
  ) {
    return true;
  }

  if (pass.excludedNetworks.includes(leg.network)) {
    return false;
  }

  return pass.coveredNetworks.includes(leg.network);
}

function getCandidateDaySets(pass: PassDefinition, safeDays: number): number[][] {
  if (pass.validDays > safeDays) return [];

  if (pass.mustBeConsecutive || pass.validDays === 1) {
    const sets: number[][] = [];
    for (let start = 1; start <= safeDays - pass.validDays + 1; start++) {
      const days: number[] = [];
      for (let d = start; d < start + pass.validDays; d++) {
        days.push(d);
      }
      sets.push(days);
    }
    return sets;
  }

  // Non-consecutive mobile passes (e.g., SUNQ North 2D within 3 days, 3D within 5 days)
  const maxSpan =
    pass.id === "sunq-north-2d"
      ? 3
      : pass.id === "sunq-north-3d"
        ? 5
        : pass.validDays + 2;
  const results: number[][] = [];

  const backtrack = (nextDay: number, chosen: number[]) => {
    if (chosen.length === pass.validDays) {
      if (chosen[chosen.length - 1] - chosen[0] < maxSpan) {
        results.push([...chosen]);
      }
      return;
    }
    const remaining = pass.validDays - chosen.length;
    for (let d = nextDay; d <= safeDays - remaining + 1; d++) {
      if (chosen.length > 0 && d - chosen[0] >= maxSpan) break;
      chosen.push(d);
      backtrack(d + 1, chosen);
      chosen.pop();
    }
  };
  backtrack(1, []);
  return results;
}

function evaluatePassOverDays(
  cityId: SupportedCityId,
  pass: PassDefinition,
  breakdowns: DayBreakdown[],
  dayPlans: DayPlanInput[],
  activeDays: number[],
  jpyToKrw: number,
  baselineJpy: number,
  airportMode: string
): EvaluatedStrategy {
  const { transit, config, attractionMap, zoneMap } = getCityIndex(cityId);
  const activeDaySet = new Set(activeDays);
  const startDay = activeDays[0];
  const endDay = activeDays[activeDays.length - 1];
  const isConsecutive = endDay - startDay + 1 === activeDays.length;

  let extraTransitJpy = 0;
  let attractionCostJpy = 0;
  const rapitSurcharge = transit.expressFares.rapitExpressSurchargeJpy ?? 700;

  for (let i = 0; i < breakdowns.length; i++) {
    const bd = breakdowns[i];
    const inWindow = activeDaySet.has(bd.day);

    for (const leg of bd.legs) {
      if (inWindow && isLegCoveredByPass(leg, pass, zoneMap)) {
        continue;
      } else if (
        inWindow &&
        pass.coversAirportExpress === "nankai-local" &&
        leg.isAirportTransfer &&
        leg.expressKind === "rapit" &&
        leg.network === "airport-nankai"
      ) {
        // Base Nankai fare covered; only 2026 revised Rapi:t seat supplement needed
        extraTransitJpy += rapitSurcharge;
      } else {
        extraTransitJpy += leg.fareJpy;
      }
    }

    const plan = dayPlans[i];
    if (plan) {
      for (const attrId of plan.attractions) {
        const attr = attractionMap.get(attrId);
        if (!attr) continue;
        if (
          inWindow &&
          pass.includesAmazingAttractions &&
          attr.includedInAmazingPass
        ) {
          continue;
        }
        if (
          inWindow &&
          pass.id === "dazaifu-yanagawa-2d" &&
          attr.id === "yanagawa-boat"
        ) {
          continue;
        }
        attractionCostJpy += attr.regularPriceJpy;
      }
    }
  }

  const totalJpy = pass.priceJpy + extraTransitJpy + attractionCostJpy;
  const diffVsBaselineJpy = totalJpy - baselineJpy;

  const affiliateIds = [pass.affiliateRefId];
  const expressAff = getExpressAffiliateForAirportMode(airportMode);
  if (expressAff && pass.coversAirportExpress !== airportMode) {
    affiliateIds.push(expressAff);
  }

  const windowLabel =
    activeDays.length === 1
      ? `${startDay}일차 집중 적용`
      : isConsecutive
        ? `${startDay}~${endDay}일차 연속 적용`
        : `${activeDays.join("·")}일차 비연속 선택 적용`;

  return {
    id: isConsecutive
      ? `${pass.id}-d${startDay}-${endDay}`
      : `${pass.id}-d${activeDays.join("_")}`,
    title: pass.nameKo,
    subtitle: `${windowLabel} + 나머지 일정 ${config.icCardName} 단품`,
    totalJpy,
    totalKrw: Math.round(totalJpy * jpyToKrw),
    passCostJpy: pass.priceJpy,
    extraTransitJpy,
    attractionCostJpy,
    diffVsBaselineJpy,
    diffVsBaselineKrw: Math.round(diffVsBaselineJpy * jpyToKrw),
    appliedWindow: { startDay, endDay },
    appliedDays: activeDays,
    passDefinition: pass,
    affiliateIds,
    pros: pass.pros,
    caveat: pass.caveat,
  };
}

function getExpressOnlyTitle(
  cityId: SupportedCityId,
  airportMode: string
): string {
  if (cityId === "tokyo") {
    if (airportMode === "skyliner") {
      return "패스 없이 Suica + 스카이라이너 온라인 할인권만 사전 예매";
    }
    if (airportMode === "nex") {
      return "패스 없이 Suica + N'EX 왕복 할인권(5,200엔)만 사전 예매";
    }
    return "패스 없이 Suica + 공항 특급 할인권만 사전 예매";
  }
  return airportMode === "rapit"
    ? "패스 없이 ICOCA + 라피트 디지털 할인권만 사전 예매"
    : "패스 없이 ICOCA + 하루카 외국인 할인권만 사전 예매";
}

export function calculateCityPassRoi(
  cityId: SupportedCityId,
  input: PassCalcInput
): PassCalcResult {
  const { transit, config, zoneMap, attractionMap } = getCityIndex(cityId);
  const safeDays = Math.max(2, Math.min(6, Math.trunc(input.days)));
  const safeBaseZoneId = zoneMap.has(input.baseZoneId)
    ? input.baseZoneId
    : config.defaultBaseZoneId;
  const normalizedPlans = normalizeDayPlans(
    safeDays,
    safeBaseZoneId,
    input.dayPlans
  );
  const safeInput: PassCalcInput = {
    ...input,
    baseZoneId: safeBaseZoneId,
    days: safeDays,
    dayPlans: normalizedPlans,
  };

  const regularBreakdowns = buildDayBreakdowns(
    cityId,
    safeInput,
    normalizedPlans,
    false
  );
  const regularTransitJpy = regularBreakdowns.reduce(
    (s, b) => s + b.transitJpy,
    0
  );
  const totalAttractionsJpy = regularBreakdowns.reduce(
    (s, b) => s + b.attractionsJpy,
    0
  );
  const baselineTotalJpy = regularTransitJpy + totalAttractionsJpy;

  const expressAff = getExpressAffiliateForAirportMode(safeInput.airportMode);
  const baselineAffiliateIds = expressAff ? [expressAff] : [];

  const baselineIcoca: EvaluatedStrategy = {
    id: "icoca-baseline",
    title: `${config.icCardName} 단품 (패스 없이 현장 정가 기준)`,
    subtitle: "모든 전철·공항·입장권을 단품으로 개별 결제",
    totalJpy: baselineTotalJpy,
    totalKrw: Math.round(baselineTotalJpy * safeInput.jpyToKrw),
    passCostJpy: 0,
    extraTransitJpy: regularTransitJpy,
    attractionCostJpy: totalAttractionsJpy,
    diffVsBaselineJpy: 0,
    diffVsBaselineKrw: 0,
    affiliateIds: baselineAffiliateIds,
    pros: [
      "JR·사철·지하철 노선 제한 없이 모든 전철 1초 태그",
      "일정 변경 시 패스 본전 압박 없음",
    ],
  };

  const discountedBreakdowns = buildDayBreakdowns(
    cityId,
    safeInput,
    normalizedPlans,
    true
  );
  const discountedTransitJpy = discountedBreakdowns.reduce(
    (s, b) => s + b.transitJpy,
    0
  );
  const expressTotalJpy = discountedTransitJpy + totalAttractionsJpy;

  const strategies: EvaluatedStrategy[] = [baselineIcoca];

  if (expressTotalJpy < baselineTotalJpy) {
    strategies.push({
      id: "icoca-plus-express",
      title: getExpressOnlyTitle(cityId, safeInput.airportMode),
      subtitle: `복잡한 패스 없이 공항 특급만 사전 할인 예매 + 시내 ${config.icCardName}`,
      totalJpy: expressTotalJpy,
      totalKrw: Math.round(expressTotalJpy * safeInput.jpyToKrw),
      passCostJpy: 0,
      extraTransitJpy: discountedTransitJpy,
      attractionCostJpy: totalAttractionsJpy,
      diffVsBaselineJpy: expressTotalJpy - baselineTotalJpy,
      diffVsBaselineKrw: Math.round(
        (expressTotalJpy - baselineTotalJpy) * safeInput.jpyToKrw
      ),
      affiliateIds: baselineAffiliateIds,
      pros: [
        "노선 제약 zero — JR·사철·지하철 자유 환승",
        "공항 특급 온라인 사전 할인으로 확실한 절약",
      ],
    });
  }

  let busSingleTotalJpy = baselineTotalJpy;
  let hasHighwayBusAlt = false;

  if (cityId === "fukuoka") {
    let busSingleTransitJpy = 0;
    for (const bd of discountedBreakdowns) {
      for (const leg of bd.legs) {
        if (leg.altBusFareJpy !== undefined) {
          busSingleTransitJpy += Math.min(leg.fareJpy, leg.altBusFareJpy);
          if (leg.altBusFareJpy < leg.fareJpy) {
            const fromRegion = zoneMap.get(leg.from)?.region;
            const toRegion = zoneMap.get(leg.to)?.region;
            if (
              (fromRegion !== undefined &&
                fromRegion !== "fukuoka" &&
                fromRegion !== "airport") ||
              (toRegion !== undefined &&
                toRegion !== "fukuoka" &&
                toRegion !== "airport")
            ) {
              hasHighwayBusAlt = true;
            }
          }
        } else {
          busSingleTransitJpy += leg.fareJpy;
        }
      }
    }
    busSingleTotalJpy = busSingleTransitJpy + totalAttractionsJpy;

    if (busSingleTotalJpy < baselineTotalJpy) {
      strategies.push({
        id: "icoca-bus-single",
        title: hasHighwayBusAlt
          ? `고속버스 + ${config.icCardName} 단품 (패스 없음)`
          : `도심 버스 + ${config.icCardName} 단품 (패스 없음)`,
        subtitle: hasHighwayBusAlt
          ? `유후인·벳푸 등 고속버스 단품 + 시내 ${config.icCardName} 개별 결제`
          : `하카타·텐진·나카스 150엔 도심 버스 + 시내 ${config.icCardName} 개별 결제`,
        totalJpy: busSingleTotalJpy,
        totalKrw: Math.round(busSingleTotalJpy * safeInput.jpyToKrw),
        passCostJpy: 0,
        extraTransitJpy: busSingleTransitJpy,
        attractionCostJpy: totalAttractionsJpy,
        diffVsBaselineJpy: busSingleTotalJpy - baselineTotalJpy,
        diffVsBaselineKrw: Math.round(
          (busSingleTotalJpy - baselineTotalJpy) * safeInput.jpyToKrw
        ),
        affiliateIds: baselineAffiliateIds,
        pros: hasHighwayBusAlt
          ? [
              "고속버스 단품 요금이 산큐패스·JR 패스 본전보다 저렴할 때 불필요한 패스 지출 차단",
              "일정 변경·연속 사용 압박 없이 필요한 구간만 유연하게 예약·탑승",
            ]
          : [
              "하카타·텐진·나카스 도심 구간 150엔 버스로 지하철(210엔) 대비 소폭 절약",
              "패스 제약 없이 모든 교통수단 단품 이용",
            ],
        caveat: hasHighwayBusAlt
          ? "JR 특급·신칸센 대비 이동시간이 길며, 유후인·벳푸·구마모토·나가사키 고속버스는 사전 좌석 예약이 필요합니다."
          : undefined,
      });
    }
  }

  const bestPerPass = new Map<string, EvaluatedStrategy>();

  for (const pass of transit.passes) {
    if (pass.validDays > safeDays) continue;
    let bestWindowStrat: EvaluatedStrategy | null = null;
    const candidateDaySets = getCandidateDaySets(pass, safeDays);
    const passBaselineJpy =
      cityId === "fukuoka" && pass.id.startsWith("sunq-")
        ? Math.min(baselineTotalJpy, busSingleTotalJpy)
        : baselineTotalJpy;

    for (const activeDays of candidateDaySets) {
      const evaluated = evaluatePassOverDays(
        cityId,
        pass,
        discountedBreakdowns,
        normalizedPlans,
        activeDays,
        safeInput.jpyToKrw,
        passBaselineJpy,
        safeInput.airportMode
      );
      if (!bestWindowStrat || evaluated.totalJpy < bestWindowStrat.totalJpy) {
        bestWindowStrat = evaluated;
      }
    }

    if (bestWindowStrat) {
      bestPerPass.set(pass.id, bestWindowStrat);
      strategies.push(bestWindowStrat);
    }
  }

  const sorted = [...strategies].sort((a, b) => {
    if (a.totalJpy !== b.totalJpy) return a.totalJpy - b.totalJpy;
    return a.passCostJpy - b.passCostJpy;
  });

  const bestStrategy = sorted[0];
  const effectiveBaselineJpy =
    cityId === "fukuoka" && bestStrategy.passDefinition?.id.startsWith("sunq-")
      ? Math.min(baselineTotalJpy, busSingleTotalJpy)
      : baselineTotalJpy;
  const savingsVsBaselineJpy = Math.max(
    0,
    effectiveBaselineJpy - bestStrategy.totalJpy
  );
  const savingsVsBaselineKrw = Math.round(
    savingsVsBaselineJpy * safeInput.jpyToKrw
  );

  // Osaka Amazing Pass benchmark (backward compatibility) & multi-city benchmark comparison
  const amazing1d = bestPerPass.get("osaka-amazing-1d");
  const amazingPassComparison = amazing1d
    ? {
        passCostJpy: amazing1d.passCostJpy,
        diffVsBestJpy: amazing1d.totalJpy - bestStrategy.totalJpy,
      }
    : undefined;

  let benchmarkPassComparison: BenchmarkPassComparison | undefined;
  if (cityId === "osaka" && amazing1d && amazing1d.passDefinition) {
    benchmarkPassComparison = {
      passId: amazing1d.passDefinition.id,
      passName: "오사카 주유패스 1일권(3,500엔)",
      passPriceJpy: amazing1d.passDefinition.priceJpy,
      passCostJpy: amazing1d.passCostJpy,
      diffVsBestJpy: amazing1d.totalJpy - bestStrategy.totalJpy,
      note: "무료 관광지 2~3곳 이상일 때 본전",
    };
  } else if (cityId === "tokyo") {
    const tokyoBench =
      bestPerPass.get("tokyo-subway-72h") ??
      bestPerPass.get("tokyo-subway-48h") ??
      bestPerPass.get("tokyo-subway-24h");
    if (tokyoBench && tokyoBench.passDefinition) {
      benchmarkPassComparison = {
        passId: tokyoBench.passDefinition.id,
        passName: `${tokyoBench.passDefinition.shortName}(${tokyoBench.passDefinition.priceJpy.toLocaleString("ko-KR")}엔)`,
        passPriceJpy: tokyoBench.passDefinition.priceJpy,
        passCostJpy: tokyoBench.passCostJpy,
        diffVsBestJpy: tokyoBench.totalJpy - bestStrategy.totalJpy,
        note: "도쿄메트로·도에이 지하철 하루 3~4회 이상 시 본전",
      };
    }
  } else if (cityId === "fukuoka") {
    const hasLongKyushuSuburb = normalizedPlans.some((p) =>
      p.spots.some((s) =>
        ["yufuin", "beppu", "kumamoto", "nagasaki", "mojiko"].includes(s)
      )
    );
    const fukuokaBench = hasLongKyushuSuburb
      ? bestStrategy.id === "icoca-bus-single"
        ? (bestPerPass.get("sunq-north-2d") ??
          bestPerPass.get("jr-north-kyushu-3d"))
        : (bestPerPass.get("jr-north-kyushu-3d") ??
          bestPerPass.get("sunq-north-2d"))
      : bestPerPass.get("fukuoka-subway-1d");
    if (fukuokaBench && fukuokaBench.passDefinition) {
      benchmarkPassComparison = {
        passId: fukuokaBench.passDefinition.id,
        passName: `${fukuokaBench.passDefinition.shortName}(${fukuokaBench.passDefinition.priceJpy.toLocaleString("ko-KR")}엔)`,
        passPriceJpy: fukuokaBench.passDefinition.priceJpy,
        passCostJpy: fukuokaBench.passCostJpy,
        diffVsBestJpy: fukuokaBench.totalJpy - bestStrategy.totalJpy,
        note:
          fukuokaBench.passDefinition.id === "fukuoka-subway-1d"
            ? "지하철 하루 3회 이상 시 본전 · 비자/마스터 컨택리스 태그 자동 640엔 상한"
            : "북규슈 근교 2곳 이상 이동 시 본전 (단독 1곳은 단품/투어 유리)",
      };
    }
  }

  // Reorder optimization tip for separated suburban days using wide-area multi-day passes
  let reorderTip: string | undefined;
  const homeRegion = zoneMap.get(safeInput.baseZoneId)?.region ?? config.homeRegion;
  const suburbanDayNums: number[] = [];
  for (let i = 0; i < safeDays; i++) {
    const spots = normalizedPlans[i]?.spots ?? [];
    const hasSuburb = spots.some((s) => {
      const z = zoneMap.get(s);
      return z && z.region !== homeRegion && z.region !== "airport";
    });
    if (hasSuburb) suburbanDayNums.push(i + 1);
  }
  if (
    suburbanDayNums.length >= 2 &&
    suburbanDayNums[suburbanDayNums.length - 1] - suburbanDayNums[0] >=
      suburbanDayNums.length
  ) {
    const suburbanPlans = suburbanDayNums.map((d) => normalizedPlans[d - 1]);
    const otherPlans = normalizedPlans.filter(
      (_, idx) => !suburbanDayNums.includes(idx + 1)
    );
    const reorderedPlans = [
      ...otherPlans.slice(0, 1),
      ...suburbanPlans,
      ...otherPlans.slice(1),
    ].map((p, idx) => ({ ...p, day: idx + 1 }));

    const reorderedBreakdowns = buildDayBreakdowns(
      cityId,
      { ...safeInput, dayPlans: reorderedPlans },
      reorderedPlans,
      true
    );
    const reorderedExpressTotal =
      reorderedBreakdowns.reduce((s, b) => s + b.transitJpy, 0) +
      totalAttractionsJpy;

    let bestReorderedJpy = Math.min(
      bestStrategy.totalJpy,
      reorderedExpressTotal
    );
    let winningReorderedPass = "";

    for (const pass of transit.passes) {
      if (
        !pass.mustBeConsecutive ||
        pass.validDays < 2 ||
        pass.validDays > safeDays
      ) {
        continue;
      }
      if (pass.maxRegionScope !== config.widePassScope) continue;
      const reorderedDaySets = getCandidateDaySets(pass, safeDays);
      for (const activeDays of reorderedDaySets) {
        const cand = evaluatePassOverDays(
          cityId,
          pass,
          reorderedBreakdowns,
          reorderedPlans,
          activeDays,
          safeInput.jpyToKrw,
          baselineTotalJpy,
          safeInput.airportMode
        );
        if (cand.totalJpy < bestReorderedJpy) {
          bestReorderedJpy = cand.totalJpy;
          winningReorderedPass = pass.shortName;
        }
      }
    }

    const trueExtraSavingJpy =
      Math.min(bestStrategy.totalJpy, reorderedExpressTotal) - bestReorderedJpy;
    if (winningReorderedPass && trueExtraSavingJpy >= 300) {
      const extraSaveKrw = Math.round(trueExtraSavingJpy * safeInput.jpyToKrw);
      reorderTip = `근교 일정(${suburbanDayNums.join("·")}일차)을 연속된 날짜로 붙여서 '${winningReorderedPass}'를 쓰면 지금보다 약 ${extraSaveKrw.toLocaleString("ko-KR")}원 더 아낄 수 있습니다!`;
    }
  }

  let verdictType: PassCalcResult["verdictType"];
  let verdictHeadline: string;
  let verdictSubtext: string;

  const benchShortLabel =
    cityId === "osaka"
      ? "주유패스"
      : cityId === "tokyo"
        ? "서브웨이 패스"
        : benchmarkPassComparison?.passId.startsWith("jr-north-kyushu")
          ? "JR 북규슈 패스"
          : benchmarkPassComparison?.passId.startsWith("sunq-")
            ? "산큐패스"
            : "지하철 1일권";
  const expressPairLabel =
    cityId === "osaka"
      ? "라피트/하루카"
      : cityId === "tokyo"
        ? "스카이라이너/N'EX"
        : "공항선 지하철/직행버스";

  if (bestStrategy.passDefinition) {
    verdictType = "pass_wins";
    verdictHeadline = `${bestStrategy.passDefinition.shortName} 구매 시 ${savingsVsBaselineKrw.toLocaleString("ko-KR")}원 이득!`;
    const activeDays = bestStrategy.appliedDays ?? [];
    const isConsecutive =
      !bestStrategy.appliedWindow ||
      bestStrategy.appliedWindow.endDay -
        bestStrategy.appliedWindow.startDay +
        1 ===
        (activeDays.length || 1);
    const usagePhrase =
      bestStrategy.appliedWindow?.startDay ===
      bestStrategy.appliedWindow?.endDay
        ? `${bestStrategy.appliedWindow?.startDay}일차에 집중 사용`
        : isConsecutive
          ? `${bestStrategy.appliedWindow?.startDay}~${bestStrategy.appliedWindow?.endDay}일차 연속 사용`
          : `${activeDays.join("·")}일차 비연속 선택 사용`;
    const contactlessHint =
      bestStrategy.passDefinition.id === "fukuoka-subway-1d"
        ? "(또는 비자·마스터 컨택리스 카드 태그 시 자동 640엔 상한 적용)"
        : "";
    verdictSubtext = `${usagePhrase}${contactlessHint}하고 나머지 일정은 ${config.icCardName} 단품으로 이동하는 것이 최저가입니다.`;
  } else if (bestStrategy.id === "icoca-plus-express") {
    verdictType = "express_only_wins";
    const benchLossKrw =
      benchmarkPassComparison && benchmarkPassComparison.diffVsBestJpy > 0
        ? Math.round(benchmarkPassComparison.diffVsBestJpy * safeInput.jpyToKrw)
        : 0;
    verdictHeadline =
      benchLossKrw > 0
        ? `${benchShortLabel} 사면 ${benchLossKrw.toLocaleString("ko-KR")}원 손해! ${config.icCardName} + 공항 특급만 예매하세요`
        : `복잡한 교통패스 불필요! ${config.icCardName} + 공항 특급 할인권이 최저가입니다`;
    verdictSubtext = `이 일정은 패스 본전에 못 미칩니다. ${expressPairLabel}만 사전 할인으로 챙기고 시내는 ${config.icCardName} 태그가 가장 저렴하고 편합니다.`;
  } else if (bestStrategy.id === "icoca-bus-single" && hasHighwayBusAlt) {
    verdictType = "icoca_wins";
    const benchLossKrw =
      benchmarkPassComparison && benchmarkPassComparison.diffVsBestJpy > 0
        ? Math.round(benchmarkPassComparison.diffVsBestJpy * safeInput.jpyToKrw)
        : 0;
    verdictHeadline =
      benchLossKrw > 0
        ? `${benchShortLabel} 사면 ${benchLossKrw.toLocaleString("ko-KR")}원 손해! 고속버스 + ${config.icCardName} 단품이 최저가입니다`
        : `패스 없이 고속버스 + ${config.icCardName} 단품 이동이 가장 저렴합니다`;
    verdictSubtext = `근교 구간은 고속버스 단품(또는 1일 버스투어), 시내는 교통카드(${config.icCardName})·컨택리스 태그(지하철 1일 640엔 자동 상한)로 이동하는 것이 산큐패스·JR 패스보다 저렴합니다.`;
  } else {
    verdictType = "icoca_wins";
    const benchLossKrw =
      benchmarkPassComparison && benchmarkPassComparison.diffVsBestJpy > 0
        ? Math.round(benchmarkPassComparison.diffVsBestJpy * safeInput.jpyToKrw)
        : 0;
    verdictHeadline =
      benchLossKrw > 0
        ? `${benchShortLabel} 사면 ${benchLossKrw.toLocaleString("ko-KR")}원 손해! ${config.icCardName} 단품이 최저가입니다`
        : `패스 없이 ${config.icCardName} 단품 이동이 가장 저렴합니다`;
    verdictSubtext =
      cityId === "fukuoka"
        ? `후쿠오카 시내는 교통카드(${config.icCardName}) 또는 비자·마스터 컨택리스 카드 태그(지하철 1일 640엔 자동 상한)로 패스 제약 없이 이동하는 것이 가장 저렴하고 편합니다.`
        : `모든 노선(JR·사철·지하철) 제약 없이 ${config.icCardName} 하나로 이동하는 것이 비용·동선 모두 유리합니다.`;
  }

  // Scan active normalizedPlans for attraction & theme-park affiliates
  const hasUsj = normalizedPlans.some(
    (p) => p.spots.includes("usj") || p.attractions.includes("usj-1day")
  );
  const hasDisney = normalizedPlans.some(
    (p) =>
      p.spots.includes("disney") ||
      p.attractions.includes("disneyland-1day") ||
      p.attractions.includes("disneysea-1day")
  );
  const hasYufuin = normalizedPlans.some((p) => p.spots.includes("yufuin"));

  const affSet = new Set<string>(bestStrategy.affiliateIds);
  for (const plan of normalizedPlans) {
    for (const attrId of plan.attractions) {
      const attr = attractionMap.get(attrId);
      if (attr?.affiliateRefId) {
        affSet.add(attr.affiliateRefId);
      }
    }
  }
  if (hasUsj) affSet.add("klook-usj");
  if (hasDisney) affSet.add("klook-tokyo-disney");
  if (cityId === "fukuoka" && hasYufuin && !bestStrategy.passDefinition) {
    affSet.add("klook-yufuin-daytour");
  }
  affSet.add("airalo-japan-esim");

  return {
    cityId,
    baselineIcoca,
    bestStrategy,
    allStrategies: sorted.slice(0, 6),
    dayBreakdowns: discountedBreakdowns,
    verdictType,
    verdictHeadline,
    verdictSubtext,
    savingsVsBaselineJpy,
    savingsVsBaselineKrw,
    amazingPassComparison,
    benchmarkPassComparison,
    reorderTip,
    recommendedAffiliateIds: Array.from(affSet),
    hasUsj,
  };
}

export function calculateOsakaPassRoi(input: PassCalcInput): PassCalcResult {
  return calculateCityPassRoi("osaka", input);
}
