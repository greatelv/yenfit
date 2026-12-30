import type { SupportedCityId } from "./data";

export interface FxScenarioItem {
  id: "low" | "today" | "high";
  label: string;
  badge: string;
  rate100: number;
  perPersonKrw: number;
  groupKrw: number;
  diffPerPersonKrw: number;
  diffPct: number;
}

export function calculateFxScenarios(
  totalPerPersonKrw: number,
  totalGroupKrw: number,
  currentJpyToKrw: number
): FxScenarioItem[] {
  const safeCurrentRate = currentJpyToKrw > 0 ? currentJpyToKrw : 9.15;
  const currentRate100 = Math.round(safeCurrentRate * 100);

  const build = (
    id: FxScenarioItem["id"],
    label: string,
    badge: string,
    targetRate100: number,
    useExactBase: boolean
  ): FxScenarioItem => {
    const ratio = useExactBase ? 1 : targetRate100 / 100 / safeCurrentRate;
    const perPersonKrw = useExactBase
      ? Math.round(totalPerPersonKrw)
      : Math.round(totalPerPersonKrw * ratio);
    const groupKrw = useExactBase
      ? Math.round(totalGroupKrw)
      : Math.round(totalGroupKrw * ratio);
    const diffPerPersonKrw = perPersonKrw - Math.round(totalPerPersonKrw);
    const diffPct =
      totalPerPersonKrw > 0
        ? Math.round((diffPerPersonKrw / totalPerPersonKrw) * 1000) / 10
        : 0;

    return {
      id,
      label,
      badge,
      rate100: targetRate100,
      perPersonKrw,
      groupKrw,
      diffPerPersonKrw,
      diffPct,
    };
  };

  return [
    build("low", "엔저 시나리오", "100엔 = 850원", 850, false),
    build(
      "today",
      "오늘 적용 기준",
      `100엔 = ${currentRate100.toLocaleString("ko-KR")}원`,
      currentRate100,
      true
    ),
    build("high", "엔고 시나리오", "100엔 = 1,050원", 1050, false),
  ];
}

export interface EsimRecommendation {
  dataTier: "3GB" | "5GB" | "10GB";
  badge: string;
  headline: string;
  description: string;
  ctaLabel: string;
}

export function getRecommendedEsimPlan(days: number): EsimRecommendation {
  if (days <= 3) {
    return {
      dataTier: "3GB",
      badge: "2~3일 일정 → 3GB 추천",
      headline: "단기 2~3일 일정에는 3GB 요금제가 가장 합리적입니다",
      description:
        "구글맵·파파고·카톡·웹검색 중심 사용 시 3GB로 충분하며, 불필요한 무제한 요금을 아낄 수 있습니다.",
      ctaLabel: "Airalo 일본 eSIM 3GB 요금제 보기",
    };
  }
  if (days <= 5) {
    return {
      dataTier: "5GB",
      badge: "4~5일 일정 → 5GB 추천",
      headline: "표준 4~5일 일정에는 5GB 요금제를 추천합니다",
      description:
        "지도·교통 조회·SNS 사진 업로드·맛집 검색을 넉넉히 커버하며 착륙 즉시 5G로 개통됩니다.",
      ctaLabel: "Airalo 일본 eSIM 5GB 요금제 보기",
    };
  }
  return {
    dataTier: "10GB",
    badge: "6일+ 일정 → 10GB 추천",
    headline: "6일 이상 장기·근교 일정에는 10GB 요금제가 안심됩니다",
    description:
      "장거리 열차 이동·영상 통화·쇼핑 실시간 가격비교까지 데이터 걱정 없이 사용할 수 있습니다.",
    ctaLabel: "Airalo 일본 eSIM 10GB 요금제 보기",
  };
}

const CITY_STAY_TRIP_MAP: Record<
  SupportedCityId,
  { defaultRefId: string; byZone: Record<string, string> }
> = {
  osaka: {
    defaultRefId: "trip-osaka-namba",
    byZone: {
      namba: "trip-osaka-namba",
      umeda: "trip-osaka-umeda",
      tennoji: "trip-osaka-tennoji",
      kyoto: "trip-kyoto-station",
    },
  },
  tokyo: {
    defaultRefId: "trip-tokyo-shinjuku",
    byZone: {
      shinjuku: "trip-tokyo-shinjuku",
      ueno: "trip-tokyo-ueno",
      ginza: "trip-tokyo-ginza",
      shibuya: "trip-tokyo-shibuya",
    },
  },
  fukuoka: {
    defaultRefId: "trip-fukuoka-hakata",
    byZone: {
      hakata: "trip-fukuoka-hakata",
      tenjin: "trip-fukuoka-tenjin",
      nakasu: "trip-fukuoka-nakasu",
      yufuin: "trip-fukuoka-yufuin",
    },
  },
};

const CITY_THEME_PARK_AFFILIATES: Record<SupportedCityId, string[]> = {
  osaka: ["klook-usj"],
  tokyo: ["klook-tokyo-disney", "klook-shibuya-sky"],
  fukuoka: ["klook-yufuin-daytour"],
};

export function getCityStayTripAffiliateId(
  city: SupportedCityId,
  baseZoneId: string
): string {
  const entry = CITY_STAY_TRIP_MAP[city];
  return entry.byZone[baseZoneId] ?? entry.defaultRefId;
}

export function getCityThemeParkAffiliateIds(city: SupportedCityId): string[] {
  return CITY_THEME_PARK_AFFILIATES[city];
}

export interface QuickYenSummary {
  priceTaxIncludedJpy: number;
  taxRate: 0.1 | 0.08;
  taxExcludedJpy: number;
  taxAmountJpy: number;
  upfrontTravelWalletKrw: number;
  upfrontNormalCardKrw: number;
  cardFeeDiffKrw: number;
  isTaxFreeQualified: boolean;
  shortfallForTaxFreeJpy: number;
  refundIfQualifiedJpy: number;
  refundIfQualifiedKrw: number;
  netAfterRefundIfQualifiedJpy: number;
  netAfterRefundIfQualifiedKrw: number;
  actualRefundJpy: number;
  actualRefundKrw: number;
  actualNetCostKrw: number;
}

export function calculateQuickYenSummary(
  rawPriceJpy: number,
  taxRate: 0.1 | 0.08,
  jpyToKrw: number
): QuickYenSummary {
  const priceTaxIncludedJpy =
    Number.isFinite(rawPriceJpy) && rawPriceJpy > 0
      ? Math.min(100_000_000, Math.round(rawPriceJpy))
      : 0;
  const safeFx = jpyToKrw > 0 ? jpyToKrw : 9.15;

  const taxExcludedJpy = Math.floor(priceTaxIncludedJpy / (1 + taxRate));
  const taxAmountJpy = priceTaxIncludedJpy - taxExcludedJpy;

  const upfrontTravelWalletKrw = Math.round(priceTaxIncludedJpy * safeFx);
  const upfrontNormalCardKrw = Math.round(priceTaxIncludedJpy * safeFx * 1.015);
  const cardFeeDiffKrw = upfrontNormalCardKrw - upfrontTravelWalletKrw;

  const isTaxFreeQualified = taxExcludedJpy >= 5000;
  const shortfallForTaxFreeJpy = isTaxFreeQualified
    ? 0
    : Math.max(0, 5000 - taxExcludedJpy);

  const refundIfQualifiedJpy = taxAmountJpy;
  const refundIfQualifiedKrw = Math.round(refundIfQualifiedJpy * safeFx);
  const netAfterRefundIfQualifiedJpy = taxExcludedJpy;
  const netAfterRefundIfQualifiedKrw = Math.round(
    netAfterRefundIfQualifiedJpy * safeFx
  );

  const actualRefundJpy = isTaxFreeQualified ? refundIfQualifiedJpy : 0;
  const actualRefundKrw = isTaxFreeQualified ? refundIfQualifiedKrw : 0;
  const actualNetCostKrw = isTaxFreeQualified
    ? netAfterRefundIfQualifiedKrw
    : upfrontTravelWalletKrw;

  return {
    priceTaxIncludedJpy,
    taxRate,
    taxExcludedJpy,
    taxAmountJpy,
    upfrontTravelWalletKrw,
    upfrontNormalCardKrw,
    cardFeeDiffKrw,
    isTaxFreeQualified,
    shortfallForTaxFreeJpy,
    refundIfQualifiedJpy,
    refundIfQualifiedKrw,
    netAfterRefundIfQualifiedJpy,
    netAfterRefundIfQualifiedKrw,
    actualRefundJpy,
    actualRefundKrw,
    actualNetCostKrw,
  };
}
