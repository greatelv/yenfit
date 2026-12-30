import {
  getCityConfig,
  getCityStay,
  type SupportedCityId,
} from "./data";
import { lookupFareEdge } from "./pass-engine";
import type { CuratedHotel, StayZoneProfile } from "./schemas";

export interface StayMatchInput {
  selectedSpots: string[];
  companion: "solo" | "couple" | "parents" | "kids";
  budgetTier: "budget" | "mid" | "premium";
  priority: "airport" | "nightlife" | "quiet" | "onsen";
}

export interface RankedStayZone {
  profile: StayZoneProfile;
  score: number;
  avgTransitMin: number;
  matchReasons: string[];
  hotels: CuratedHotel[];
}

export interface StayMatchResult {
  cityId: SupportedCityId;
  topZone: RankedStayZone;
  runnerUpZone: RankedStayZone;
  allRanked: RankedStayZone[];
  timeSavedVsNambaMin: number;
  timeSavedVsBenchmarkMin: number;
  benchmarkZoneName: string;
}

export function matchCityStayZones(
  cityId: SupportedCityId,
  input: StayMatchInput
): StayMatchResult {
  const stayData = getCityStay(cityId);
  const config = getCityConfig(cityId);
  const airportSet = new Set(config.airportZoneIds);

  // Filter out airport zones BEFORE empty fallback
  const filteredSpots = input.selectedSpots.filter((s) => !airportSet.has(s));
  const spots =
    filteredSpots.length > 0 ? filteredSpots : config.defaultStaySpots;

  // Osaka signals
  const kyotoCount = spots.filter(
    (s) => s === "kyoto" || s === "gion" || s === "arashiyama"
  ).length;
  const hasKyoto = kyotoCount > 0;
  const hasUsj = spots.includes("usj");
  const hasKobeOrHimeji = spots.includes("kobe") || spots.includes("himeji");

  // Tokyo signals
  const hasDisney = spots.includes("disney");
  const hasHakone = spots.includes("hakone");
  const hasKawaguchiko = spots.includes("kawaguchiko");
  const hasKamakura = spots.includes("kamakura");
  const hasYokohama = spots.includes("yokohama");
  const hasOdaiba = spots.includes("odaiba");

  // Fukuoka / Northern Kyushu signals
  const hasYufuin = spots.includes("yufuin");
  const hasBeppu = spots.includes("beppu");
  const hasOnsenSuburb = hasYufuin || hasBeppu;
  const hasKyushuRailSuburb =
    spots.includes("kumamoto") ||
    spots.includes("nagasaki") ||
    spots.includes("mojiko") ||
    spots.includes("lalaport");
  const hasDazaifuOrWest =
    spots.includes("dazaifu") ||
    spots.includes("itoshima") ||
    spots.includes("momochi") ||
    spots.includes("ohori");
  const fukuokaCitySpotCount = spots.filter((s) =>
    [
      "hakata",
      "tenjin",
      "nakasu",
      "momochi",
      "ohori",
      "lalaport",
      "dazaifu",
      "itoshima",
    ].includes(s)
  ).length;

  const ranked: RankedStayZone[] = stayData.zones.map((zone) => {
    const totalMin = spots.reduce((sum, spot) => {
      return sum + lookupFareEdge(zone.id, spot, cityId).minutes;
    }, 0);
    const avgTransitMin = Math.round(totalMin / spots.length);
    const transitScore = Math.max(5, 34 - avgTransitMin * 0.55);

    const priorityMap: Record<StayMatchInput["priority"], number> = {
      airport: zone.scores.airport * 5,
      nightlife: zone.scores.nightlife * 5,
      quiet: zone.scores.quiet * 5,
      onsen: zone.scores.onsen * 5,
    };
    const priorityScore = priorityMap[input.priority];

    let companionScore = 12;
    if (input.companion === "parents") {
      companionScore = zone.scores.quiet * 2 + zone.scores.onsen * 2;
    } else if (input.companion === "kids") {
      companionScore = zone.scores.family * 2.5 + zone.scores.airport * 1.5;
    } else if (input.companion === "couple") {
      companionScore = zone.scores.nightlife * 2 + zone.scores.quiet * 2;
    } else {
      companionScore = zone.scores.airport * 2 + zone.scores.nightlife * 2;
    }

    let routeBonus = 0;
    if (cityId === "osaka") {
      if (hasKyoto && (zone.scores.kyotoAccess ?? 0) >= 5) routeBonus += 7;
      if (hasUsj && (zone.scores.usjAccess ?? 0) >= 4) routeBonus += 5;
      if (hasKobeOrHimeji && zone.id === "umeda") routeBonus += 5;
      if (zone.id === "kyoto" && hasUsj && kyotoCount <= 1) routeBonus -= 10;
    } else if (cityId === "tokyo") {
      if (hasDisney && (zone.scores.disneyAccess ?? 0) >= 5) routeBonus += 8;
      if (
        (hasHakone || hasKawaguchiko) &&
        (zone.scores.hakoneAccess ?? 0) >= 5
      ) {
        routeBonus += 8;
      }
      if (hasKamakura && (zone.scores.kamakuraAccess ?? 0) >= 5) {
        routeBonus += 5;
      }
      if (hasYokohama && zone.id === "shibuya") routeBonus += 5;
      if (hasOdaiba && zone.id === "ginza") routeBonus += 4;
    } else if (cityId === "fukuoka") {
      if (zone.id === "hakata") {
        if (hasKyushuRailSuburb) routeBonus += 8;
        if (hasOnsenSuburb && fukuokaCitySpotCount >= 1) routeBonus += 5;
        // Ultra-close 5-min airport subway bonus
        if (input.priority === "airport") routeBonus += 6;
      } else if (zone.id === "tenjin") {
        if (hasDazaifuOrWest && (zone.scores.shoppingAccess ?? 0) >= 5) {
          routeBonus += 7;
        }
        if (spots.includes("tenjin") && !hasKyushuRailSuburb) routeBonus += 4;
      } else if (zone.id === "nakasu") {
        if (spots.includes("nakasu")) routeBonus += 5;
        if (input.priority === "onsen" && fukuokaCitySpotCount >= 2) {
          routeBonus += 6;
        }
        if (spots.includes("hakata") && spots.includes("tenjin")) {
          routeBonus += 5;
        }
      } else if (zone.id === "yufuin") {
        if (
          hasYufuin &&
          (input.priority === "onsen" || input.priority === "quiet")
        ) {
          routeBonus += 14;
        }
        if (hasYufuin && input.companion === "parents") routeBonus += 10;
        if (hasYufuin && hasBeppu) routeBonus += 8;
        if (!hasYufuin && !hasBeppu) routeBonus -= 12;
      }
    }

    let budgetBonus = 5;
    if (cityId === "osaka") {
      if (input.budgetTier === "budget" && zone.id === "tennoji") {
        budgetBonus = 10;
      } else if (
        input.budgetTier === "premium" &&
        (zone.id === "umeda" || zone.id === "kyoto")
      ) {
        budgetBonus = 9;
      } else if (
        input.budgetTier === "mid" &&
        (zone.id === "namba" || zone.id === "umeda")
      ) {
        budgetBonus = 9;
      }
    } else if (cityId === "tokyo") {
      if (input.budgetTier === "budget" && zone.id === "ueno") {
        budgetBonus = 10;
      } else if (
        input.budgetTier === "premium" &&
        (zone.id === "ginza" || zone.id === "shibuya")
      ) {
        budgetBonus = 9;
      } else if (
        input.budgetTier === "mid" &&
        (zone.id === "shinjuku" || zone.id === "ueno" || zone.id === "ginza")
      ) {
        budgetBonus = 8;
      }
    } else if (cityId === "fukuoka") {
      if (input.budgetTier === "budget") {
        if (zone.id === "tenjin" || zone.id === "nakasu") budgetBonus = 8;
        else if (zone.id === "hakata") budgetBonus = 7;
        else if (zone.id === "yufuin") budgetBonus = 0;
      } else if (input.budgetTier === "mid") {
        if (zone.id === "hakata" || zone.id === "nakasu" || zone.id === "tenjin") {
          budgetBonus = 8;
        } else if (zone.id === "yufuin") {
          budgetBonus = hasYufuin ? 6 : 3;
        }
      } else if (input.budgetTier === "premium") {
        if (zone.id === "yufuin" && hasYufuin) budgetBonus = 12;
        else if (zone.id === "hakata" || zone.id === "tenjin") budgetBonus = 8;
        else budgetBonus = 6;
      }
    }

    const totalScore = Math.round(
      transitScore + priorityScore + companionScore + routeBonus + budgetBonus
    );

    const airportSummary = zone.hanedaMinutes
      ? `나리타 ${zone.airportMinutes}분 · 하네다 ${zone.hanedaMinutes}분`
      : `공항 ${zone.airportMinutes}분`;

    const matchReasons: string[] = [
      `선택 일정 평균 편도 이동 약 ${avgTransitMin}분 · ${airportSummary}`,
    ];
    if (input.priority === "airport" && zone.scores.airport >= 5) {
      matchReasons.push(`공항 직통 접근 최강 (${zone.airportRoute})`);
    }
    if (input.priority === "nightlife" && zone.scores.nightlife >= 5) {
      matchReasons.push("24시간 돈키호테·번화가 야간 식도락 도보권");
    }
    if (input.priority === "quiet" && zone.scores.quiet >= 4) {
      matchReasons.push("번화가 소음을 피한 쾌적한 야간 치안·휴식 환경");
    }
    if (input.priority === "onsen" && zone.scores.onsen >= 4) {
      matchReasons.push("천연온천 대욕장 보유 검증 호텔 다수 포진");
    }

    if (cityId === "osaka") {
      if ((hasKyoto || hasUsj) && zone.id === "umeda") {
        matchReasons.push("교토(29분)·USJ(12분)·고베(28분) 환승 없는 최강 허브");
      }
      if (input.budgetTier === "budget" && zone.id === "tennoji") {
        matchReasons.push("난바·우메다 대비 동급 객실 1박 약 2~3만 원 절약");
      }
    } else if (cityId === "tokyo") {
      if (hasDisney && zone.id === "ginza") {
        matchReasons.push(
          "도쿄역·하초보리역 JR 게이요선 디즈니 13~15분 최단 직통"
        );
      }
      if ((hasHakone || hasKamakura || hasKawaguchiko) && zone.id === "shinjuku") {
        matchReasons.push(
          "하코네·가마쿠라·가와구치코 근교 3대장 직통 출발 관문"
        );
      }
      if (input.budgetTier === "budget" && zone.id === "ueno") {
        matchReasons.push(
          "신주쿠·긴자 대비 동급 객실 1박 3~5만 원 절약 · 스카이라이너 41분"
        );
      }
      if (hasYokohama && zone.id === "shibuya") {
        matchReasons.push("도큐 도요코선 요코하마 27분 직통 · 하라주쿠 도보권");
      }
    } else if (cityId === "fukuoka") {
      if (zone.id === "hakata") {
        if (input.priority === "airport") {
          matchReasons.push(
            "후쿠오카공항 지하철 5분(260엔) · 일본 대도시 최단 공항 초근접"
          );
        }
        if (hasKyushuRailSuburb || hasOnsenSuburb) {
          matchReasons.push(
            "규슈 신칸센·유후인노모리·고속버스·1일 버스투어 출발 1번지"
          );
        }
      }
      if (zone.id === "tenjin" && hasDazaifuOrWest) {
        matchReasons.push(
          "니시테쓰 다자이후 30분(420엔) 직결 · 이토시마·모모치 최단 접근"
        );
      }
      if (zone.id === "nakasu") {
        matchReasons.push(
          "하카타 3분·텐진 2분 황금 중앙 · 캐널시티·야타이·도심 대욕장 밀집"
        );
      }
      if (zone.id === "yufuin" && (hasYufuin || hasBeppu)) {
        matchReasons.push(
          "유후다케 노천온천·가이세키·새벽 긴린코 물안개 독점 (공항 직행버스 100분 · 벳푸 55분)"
        );
      }
    }

    const zoneHotels = stayData.hotels
      .filter((h) => h.zoneId === zone.id)
      .sort((a, b) => {
        const scoreHotel = (h: CuratedHotel) => {
          let s = 0;
          if (h.budgetTier === input.budgetTier) s += 10;
          if (input.priority === "onsen" && h.hasOnsen) s += 12;
          if (
            (input.companion === "kids" || input.companion === "parents") &&
            h.familyFriendly
          ) {
            s += 8;
          }
          if (input.priority === "quiet") s += h.quietScore * 2;
          return s;
        };
        return scoreHotel(b) - scoreHotel(a);
      });

    return {
      profile: zone,
      score: totalScore,
      avgTransitMin,
      matchReasons: matchReasons.slice(0, 3),
      hotels: zoneHotels,
    };
  });

  ranked.sort((a, b) => b.score - a.score);

  const benchmarkEntry = ranked.find(
    (r) => r.profile.id === config.benchmarkZoneId
  );
  const topZone = ranked[0];
  const timeSavedVsBenchmarkMin = benchmarkEntry
    ? Math.max(0, (benchmarkEntry.avgTransitMin - topZone.avgTransitMin) * 2)
    : 0;

  return {
    cityId,
    topZone,
    runnerUpZone: ranked[1],
    allRanked: ranked,
    timeSavedVsNambaMin: timeSavedVsBenchmarkMin,
    timeSavedVsBenchmarkMin,
    benchmarkZoneName: config.benchmarkZoneName,
  };
}

export function matchOsakaStayZones(input: StayMatchInput): StayMatchResult {
  return matchCityStayZones("osaka", input);
}
