import fxFallbackRaw from "@/data/fx-fallback.json";
import affiliatesRaw from "@/data/affiliates.json";
import osakaTransitRaw from "@/data/osaka-transit.json";
import osakaStayRaw from "@/data/osaka-stay.json";
import tokyoTransitRaw from "@/data/tokyo-transit.json";
import tokyoStayRaw from "@/data/tokyo-stay.json";
import fukuokaTransitRaw from "@/data/fukuoka-transit.json";
import fukuokaStayRaw from "@/data/fukuoka-stay.json";
import shoppingCatalogRaw from "@/data/shopping-items.json";
import guidesRaw from "@/data/guides.json";
import type {
  AffiliateEntry,
  AffiliateRegistry,
  CityStayData,
  CityTransitData,
  ExchangeRate,
  GuideArticle,
  ShoppingCatalog,
  ShoppingItem,
  TransitNetwork,
} from "./schemas";

const VERCEL_FALLBACK_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://yenfit.kr";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || VERCEL_FALLBACK_URL
).replace(/\/+$/, "");
export const SITE_NAME = "엔핏 (YenFit)";

export const SUPPORTED_CITIES = ["osaka", "tokyo", "fukuoka"] as const;
export type SupportedCityId = (typeof SUPPORTED_CITIES)[number];

export function isSupportedCity(city: string): city is SupportedCityId {
  return (SUPPORTED_CITIES as readonly string[]).includes(city);
}

export const FX_FALLBACK: ExchangeRate = fxFallbackRaw as ExchangeRate;
export const AFFILIATE_REGISTRY: AffiliateRegistry =
  affiliatesRaw as AffiliateRegistry;

export const OSAKA_TRANSIT: CityTransitData =
  osakaTransitRaw as CityTransitData;
export const OSAKA_STAY: CityStayData = osakaStayRaw as CityStayData;

export const TOKYO_TRANSIT: CityTransitData =
  tokyoTransitRaw as CityTransitData;
export const TOKYO_STAY: CityStayData = tokyoStayRaw as CityStayData;

export const FUKUOKA_TRANSIT: CityTransitData =
  fukuokaTransitRaw as CityTransitData;
export const FUKUOKA_STAY: CityStayData = fukuokaStayRaw as CityStayData;

const CITY_TRANSIT_MAP: Record<SupportedCityId, CityTransitData> = {
  osaka: OSAKA_TRANSIT,
  tokyo: TOKYO_TRANSIT,
  fukuoka: FUKUOKA_TRANSIT,
};

const CITY_STAY_MAP: Record<SupportedCityId, CityStayData> = {
  osaka: OSAKA_STAY,
  tokyo: TOKYO_STAY,
  fukuoka: FUKUOKA_STAY,
};

export function getCityTransit(cityId: string): CityTransitData {
  if (isSupportedCity(cityId)) {
    return CITY_TRANSIT_MAP[cityId];
  }
  return OSAKA_TRANSIT;
}

export function getCityStay(cityId: string): CityStayData {
  if (isSupportedCity(cityId)) {
    return CITY_STAY_MAP[cityId];
  }
  return OSAKA_STAY;
}

export interface CityAirportOption {
  id: string;
  label: string;
  shortHint: string;
}

export interface CityBaseZoneOption {
  id: string;
  label: string;
}

export interface CityConfig {
  id: SupportedCityId;
  nameKo: string;
  shortNameKo: string;
  icCardName: string;
  defaultBaseZoneId: string;
  defaultAirportMode: string;
  airportZoneIds: string[];
  hubZoneIds: string[];
  homeRegion: string;
  widePassScope: "kansai" | "kanto" | "kyushu";
  defaultLocalNetwork: TransitNetwork;
  defaultLocalFareJpy: number;
  defaultStaySpots: string[];
  benchmarkZoneId: string;
  benchmarkZoneName: string;
  baseZoneOptions: CityBaseZoneOption[];
  airportOptions: CityAirportOption[];
  defaultStayPerNightKrw: number;
  passHeroBadge: string;
  passPageTitle: string;
  passPageDescription: string;
  passMetaTitle: string;
  passMetaDescription: string;
  passEditorialHeading: string;
  passEditorialIntro: string;
  passLedgerLabel: string;
  passAttractionHint: string;
  stayHeroBadge: string;
  stayPageTitle: string;
  stayPageDescription: string;
  stayMetaTitle: string;
  stayMetaDescription: string;
  stayEditorialHeading: string;
  checklistExpressTitle: string;
  checklistExpressFallbackAffiliateId: string;
  passFaq: Array<{ q: string; a: string }>;
  stayFaq: Array<{ q: string; a: string }>;
}

export const CITY_CONFIGS: Record<SupportedCityId, CityConfig> = {
  osaka: {
    id: "osaka",
    nameKo: "오사카·간사이",
    shortNameKo: "오사카",
    icCardName: "ICOCA",
    defaultBaseZoneId: "namba",
    defaultAirportMode: "rapit",
    airportZoneIds: ["kix"],
    hubZoneIds: ["umeda", "namba"],
    homeRegion: "osaka",
    widePassScope: "kansai",
    defaultLocalNetwork: "osaka-metro",
    defaultLocalFareJpy: 240,
    defaultStaySpots: ["namba", "gion", "usj"],
    benchmarkZoneId: "namba",
    benchmarkZoneName: "난바",
    baseZoneOptions: [
      { id: "namba", label: "난바·도톤보리" },
      { id: "umeda", label: "우메다·오사카역" },
      { id: "tennoji", label: "텐노지" },
      { id: "kyoto", label: "교토역" },
    ],
    airportOptions: [
      { id: "rapit", label: "라피트", shortHint: "난바 38분" },
      { id: "haruka", label: "하루카", shortHint: "우메다·교토" },
      { id: "local", label: "공항급행", shortHint: "일반 최저가" },
    ],
    defaultStayPerNightKrw: 150000,
    passHeroBadge: "오사카·간사이 · 2026.12 최신 요금 검증",
    passPageTitle: "오사카 교통패스 일차별 본전 계산기",
    passPageDescription:
      "복잡한 간사이 패스를 일차별 연속 사용 조건과 JR·사철·메트로 제외 규칙까지 정확히 반영해 계산합니다. 손해 보는 패스는 과감히 걸러내고 진짜 최저가 조합만 추천합니다.",
    passMetaTitle:
      "2026 오사카 교통패스 본전 계산기 (주유패스·레일웨이 패스·JR 미니패스 vs ICOCA)",
    passMetaDescription:
      "오사카 2박3일~5박6일 일차별 일정을 누르면 오사카 주유패스(3,500엔), 간사이 레일웨이 패스 라이트(5,200엔), JR 간사이 미니패스(3,000엔), 라피트/하루카+ICOCA 중 진짜 최저가를 30초 만에 계산합니다.",
    passEditorialHeading: "2026년 오사카·간사이 교통패스 핵심 변경점 총정리",
    passEditorialIntro:
      '최근 2년 사이 간사이 지역 철도 패스는 모바일 QR 전환과 함께 요금 체계가 크게 바뀌었습니다. 과거 블로그의 "무조건 주유패스·간사이 스루패스를 사라"는 공식을 그대로 따랐다가는 오히려 1~2만 원 이상 손해를 보는 경우가 절반을 넘습니다.',
    passLedgerLabel: "일차별 상세 구간 운임 내역 보기 (15×15 간사이 매트릭스)",
    passAttractionHint: "유료 관광지·입장권 (오사카 주유패스 본전 계산 핵심)",
    stayHeroBadge: "오사카·교토 · 동선 최적화 숙소 매칭",
    stayPageTitle: "오사카 숙소 권역 & 검증 호텔 매칭기",
    stayPageDescription:
      "교통패스 계산기에서 고른 내 일정과 실제 철도 소요시간을 기반으로 난바·우메다·텐노지·교토역 중 가장 덜 걷고 덜 환승하는 숙소 권역을 찾아드립니다.",
    stayMetaTitle:
      "오사카 숙소 위치 추천 · 난바 vs 우메다 vs 텐노지 vs 교토 동선 매칭기",
    stayMetaDescription:
      "내 오사카 여행 일정(교토·USJ·도톤보리)과 동행 유형·예산에 맞춰 이동시간을 가장 아끼는 숙소 권역과 검증 호텔 TOP 4를 30초 만에 매칭해 드립니다.",
    stayEditorialHeading:
      "오사카 4대 숙소 권역 한눈에 비교 (난바 · 우메다 · 텐노지 · 교토역)",
    checklistExpressTitle: "공항 특급열차(라피트/하루카) 또는 추천 패스 QR 예매",
    checklistExpressFallbackAffiliateId: "klook-rapit",
    passFaq: [
      {
        q: "2026년 오사카 주유패스 가격이 올랐는데 아직도 본전이 되나요?",
        a: "1일권 3,500엔·2일권 5,000엔 기준으로 오사카 지하철만 타서는 절대 본전이 나오지 않습니다. 하루에 우메다 공중정원(2,000엔)·오사카성(1,200엔)·도톤보리 크루즈(1,500엔) 등 무료 시설을 2~3곳 이상 방문할 때만 이득입니다.",
      },
      {
        q: "구 간사이 스루패스는 없어졌나요?",
        a: "네, 2024년 폐지되고 모바일 QR 방식의 '간사이 레일웨이 패스 라이트(연속 2일 5,200엔 / 3일 6,500엔)'로 개편되었습니다. JR 전 노선과 교토시영지하철은 제외되므로 반드시 내 일정으로 본전 여부를 먼저 계산해 보세요.",
      },
      {
        q: "오사카 주유패스로 USJ나 간사이공항에 갈 수 있나요?",
        a: "갈 수 없습니다. USJ는 JR 유메사키선 전용이며 간사이공항은 별도 공항판(28시간 5,300엔) 또는 라피트/하루카 단품이 필요합니다.",
      },
    ],
    stayFaq: [
      {
        q: "오사카 첫 여행인데 난바와 우메다 중 어디가 더 좋나요?",
        a: "도톤보리 먹방·야간 쇼핑과 공항 라피트 직통을 최우선으로 둔다면 난바가 좋습니다. 반면 일정 중 교토·고베·USJ가 2일 이상 포함되거나 깔끔한 도심·조용한 숙소를 선호한다면 우메다가 매일 왕복 30~45분을 아껴줍니다.",
      },
      {
        q: "오사카 성수기 숙소비를 아끼려면 어느 권역이 유리한가요?",
        a: "텐노지·아베노 권역은 미도스지선으로 난바까지 단 7분(3정거장), 공항까지 하루카 35분 최단 거리이면서도 난바·우메다 대비 동급 호텔 1박 가격이 평균 2~3만 원 저렴합니다.",
      },
    ],
  },
  tokyo: {
    id: "tokyo",
    nameKo: "도쿄·간토",
    shortNameKo: "도쿄",
    icCardName: "Suica/PASMO",
    defaultBaseZoneId: "shinjuku",
    defaultAirportMode: "nex",
    airportZoneIds: ["nrt", "hnd"],
    hubZoneIds: ["shinjuku", "ginza", "ueno", "shibuya"],
    homeRegion: "tokyo",
    widePassScope: "kanto",
    defaultLocalNetwork: "tokyo-subway",
    defaultLocalFareJpy: 180,
    defaultStaySpots: ["shinjuku", "shibuya", "asakusa", "ginza"],
    benchmarkZoneId: "shinjuku",
    benchmarkZoneName: "신주쿠",
    baseZoneOptions: [
      { id: "shinjuku", label: "신주쿠" },
      { id: "ueno", label: "우에노" },
      { id: "ginza", label: "긴자·도쿄역" },
      { id: "shibuya", label: "시부야" },
    ],
    airportOptions: [
      { id: "skyliner", label: "스카이라이너", shortHint: "나리타→우에노 41분" },
      { id: "nex", label: "N'EX 왕복할인", shortHint: "나리타→신주쿠·시부야" },
      { id: "nrt-access", label: "액세스특급", shortHint: "나리타 가성비" },
      { id: "hnd-keikyu", label: "하네다 게이큐", shortHint: "긴자 28분 · 540엔" },
      { id: "hnd-monorail", label: "하네다 모노레일", shortHint: "하마마츠초 13분" },
    ],
    defaultStayPerNightKrw: 210000,
    passHeroBadge: "도쿄·간토 · 2026.03 개정 요금 완벽 반영",
    passPageTitle: "도쿄 교통패스 일차별 본전 계산기",
    passPageDescription:
      "2026.03 인상된 도쿄 서브웨이 티켓(1,000~2,000엔)·JR 도쿠나이(870엔)·하코네 프리패스(7,100엔)·에노시마 가마쿠라 패스(1,640엔)와 스카이라이너/N'EX·하네다 공항선을 Suica 단품과 정확히 비교합니다.",
    passMetaTitle:
      "2026 도쿄 교통패스 본전 계산기 (서브웨이 72h·하코네 프리패스·스카이라이너 vs N'EX)",
    passMetaDescription:
      "도쿄 2박3일~5박6일 일차별 일정을 누르면 2026 개정 도쿄 서브웨이 티켓(24/48/72h), 하코네 프리패스(7,100엔), 가마쿠라 패스(1,640엔), JR 도쿠나이 vs Suica 단품 최저가를 30초 만에 계산합니다.",
    passEditorialHeading: "2026년 도쿄·간토 교통패스 핵심 변경점 총정리",
    passEditorialIntro:
      "2026년 3월 14일부로 도쿄 서브웨이 티켓(24h 1,000엔 / 48h 1,500엔 / 72h 2,000엔), JR 도쿠나이 패스(870엔), N'EX 왕복 할인권(5,200엔)이 일괄 인상되었습니다. 디즈니(마이하마역·치바현)·오다이바 유리카모메·근교 노선 제외 규칙까지 반영해 내 일정의 진짜 최저가를 확인하세요.",
    passLedgerLabel: "일차별 상세 구간 운임 내역 보기 (15×15 도쿄·간토 매트릭스)",
    passAttractionHint: "유료 관광지·입장권 (시부야 스카이·팀랩·디즈니 사전 예매 합산)",
    stayHeroBadge: "도쿄 4대 핵심 권역 · 나리타·하네다 동선 매칭",
    stayPageTitle: "도쿄 숙소 권역 & 검증 호텔 매칭기",
    stayPageDescription:
      "내 도쿄 일정(디즈니·시부야·아사쿠사·하코네·가마쿠라)과 공항·예산 조건에 맞춰 신주쿠·우에노·긴자·시부야 중 이동 피로를 가장 줄여주는 권역과 검증 호텔 4선을 매칭합니다.",
    stayMetaTitle:
      "도쿄 숙소 위치 추천 · 신주쿠 vs 우에노 vs 긴자 vs 시부야 동선 매칭기",
    stayMetaDescription:
      "나리타 스카이라이너·N'EX, 하네다 직통, 디즈니 15분, 하코네·가마쿠라 출발 거점까지 내 일정에 딱 맞는 도쿄 숙소 권역과 검증 호텔 TOP 4를 30초 만에 매칭합니다.",
    stayEditorialHeading:
      "도쿄 4대 숙소 권역 한눈에 비교 (신주쿠 · 우에노 · 긴자 · 시부야)",
    checklistExpressTitle: "공항 특급열차(스카이라이너/N'EX) 또는 추천 패스 예매",
    checklistExpressFallbackAffiliateId: "klook-skyliner",
    passFaq: [
      {
        q: "2026년 도쿄 서브웨이 티켓이 올랐는데 아직도 본전이 되나요?",
        a: "2026년 3월 14일 개정으로 24시간권 1,000엔, 48시간권 1,500엔, 72시간권 2,000엔이 되었습니다. 24시간권은 하루 지하철 5~6회 이상 타야 본전이지만, 72시간권은 1일 667엔 꼴이라 시내 중심 일정에서 하루 3~4회만 타도 여전히 Suica 단품보다 저렴합니다.",
      },
      {
        q: "도쿄 서브웨이 티켓이나 JR 도쿠나이 패스로 도쿄 디즈니(마이하마역)에 갈 수 있나요?",
        a: "불가능합니다. JR 게이요선 마이하마역은 도쿄 23구 밖 치바현 소속이어서 도쿄 서브웨이 티켓과 JR 도쿠나이 패스 모두 적용 제외됩니다. 디즈니 방문일은 모바일 Suica/PASMO로 이동하세요.",
      },
      {
        q: "하코네 프리패스 2일권이 7,100엔으로 올랐는데 단품보다 싼가요?",
        a: "네. 하코네 로프웨이(2,000엔)와 해적선(1,700엔) 단품도 동반 인상되어 골든코스 1회 단품 합계가 8,340엔입니다. 당일치기나 1박2일 모두 7,100엔 하코네 프리패스가 최소 1,240엔 이상 무조건 이득입니다.",
      },
    ],
    stayFaq: [
      {
        q: "도쿄 첫 여행인데 신주쿠와 우에노, 긴자 중 어디가 가장 좋나요?",
        a: "하코네·가마쿠라·가와구치코 근교 일정이 있다면 신주쿠, 나리타공항 41분 직결과 가성비를 중시한다면 우에노, 하네다공항·디즈니·조용한 효도 여행이라면 긴자·도쿄역이 최적입니다.",
      },
      {
        q: "도쿄 디즈니리조트와 오다이바 팀랩 일정에는 어느 숙소 권역이 가장 빠른가요?",
        a: "긴자·히가시긴자·하초보리 권역은 JR 게이요선으로 마이하마역(디즈니)까지 13~15분 직통이며 도요스(팀랩 플래닛)와 신바시(유리카모메)도 초근접해 가장 유리합니다.",
      },
    ],
  },
  fukuoka: {
    id: "fukuoka",
    nameKo: "후쿠오카·규슈",
    shortNameKo: "후쿠오카",
    icCardName: "SUGOCA/IC",
    defaultBaseZoneId: "hakata",
    defaultAirportMode: "subway",
    airportZoneIds: ["fuk"],
    hubZoneIds: ["hakata", "tenjin", "nakasu"],
    homeRegion: "fukuoka",
    widePassScope: "kyushu",
    defaultLocalNetwork: "fukuoka-subway",
    defaultLocalFareJpy: 210,
    defaultStaySpots: ["hakata", "tenjin", "nakasu", "dazaifu"],
    benchmarkZoneId: "hakata",
    benchmarkZoneName: "하카타",
    baseZoneOptions: [
      { id: "hakata", label: "하카타역·기온" },
      { id: "tenjin", label: "텐진·다이묘" },
      { id: "nakasu", label: "나카스·캐널시티" },
      { id: "yufuin", label: "유후인 온천" },
    ],
    airportOptions: [
      { id: "subway", label: "지하철 공항선", shortHint: "하카타 5분 · 260엔" },
      { id: "int-bus", label: "국제선 직행버스", shortHint: "환승 0회 · 380엔~" },
      {
        id: "yufuin-bus",
        label: "유후인 직행버스",
        shortHint: "공항→유후인 100분",
      },
    ],
    defaultStayPerNightKrw: 140000,
    passHeroBadge: "후쿠오카·북규슈 · 2025/2026 개정 요금 반영",
    passPageTitle: "후쿠오카·북규슈 교통패스 본전 계산기",
    passPageDescription:
      "2025.04 인상된 JR 북규슈 레일패스(3일 15,000엔/5일 17,000엔), 비연속 모바일 산큐패스(8,000/10,000엔), 후쿠오카 지하철 1일권(640엔·컨택리스 자동 상한)을 교통카드 단품과 정확히 비교합니다.",
    passMetaTitle:
      "2026 후쿠오카 교통패스 본전 계산기 (JR 북규슈 vs 산큐패스 vs 지하철 1일권)",
    passMetaDescription:
      "후쿠오카 2박3일~5박6일 일차별 일정을 누르면 JR 북규슈 레일패스(15,000엔), 모바일 산큐패스(8,000~10,000엔), 지하철 1일권(640엔) vs 교통카드 단품 최저가를 30초 만에 계산합니다.",
    passEditorialHeading: "2026년 후쿠오카·북규슈 교통패스 핵심 변경점 총정리",
    passEditorialIntro:
      "JR 규슈의 2025년 4월 운임·패스 인상(3일권 15,000엔 · 공식 온라인 14,000엔), 산큐패스 모바일 비연속 개편(2일 8,000엔 / 3일 10,000엔), 그리고 후쿠오카 시영지하철 비자·마스터 컨택리스 1일 640엔 자동 상한제까지 완벽 반영해 불필요한 패스 지출을 막아드립니다.",
    passLedgerLabel:
      "일차별 상세 구간 운임 내역 보기 (14×14 후쿠오카·북규슈 매트릭스)",
    passAttractionHint:
      "유료 관광지·입장권·일일투어 (타워·팀랩·벳푸 지옥온천 합산)",
    stayHeroBadge: "후쿠오카·유후인 · 동선 최적화 숙소 매칭",
    stayPageTitle: "후쿠오카·유후인 숙소 권역 & 검증 호텔 매칭기",
    stayPageDescription:
      "내 후쿠오카·북규슈 일정(유후인·벳푸·구마모토·다자이후·시내 쇼핑)과 동행 유형에 맞춰 하카타·텐진·나카스·유후인 료칸 분숙 중 최적 권역과 검증 호텔 4선을 매칭합니다.",
    stayMetaTitle:
      "후쿠오카 숙소 위치 추천 · 하카타 vs 텐진 vs 나카스 vs 유후인 료칸 매칭기",
    stayMetaDescription:
      "공항 지하철 5분 하카타, 쇼핑 중심 텐진, 도심 대욕장 나카스, 효도 온천 유후인 료칸까지 내 일정에 딱 맞는 후쿠오카 숙소 권역과 검증 호텔 TOP 4를 30초 만에 매칭합니다.",
    stayEditorialHeading:
      "후쿠오카·북규슈 4대 숙소 권역 한눈에 비교 (하카타 · 텐진 · 나카스 · 유후인)",
    checklistExpressTitle:
      "추천 패스(JR 북규슈/산큐패스) 또는 유후인 투어·전망대 QR 예매",
    checklistExpressFallbackAffiliateId: "klook-fukuoka-subway-1d",
    passFaq: [
      {
        q: "후쿠오카 시내 2박3일 여행인데 지하철 1일권(640엔)을 미리 사야 하나요?",
        a: "하루에 시영지하철을 3회 이상(공항 260엔+시내 210엔×2=680엔) 탈 때만 본전입니다. 특히 트래블월렛·트래블로그 등 비자·마스터 컨택리스 지원 카드로 개찰구를 태그하면 별도 1일권을 사지 않아도 하루 누적 640엔에서 자동 상한 정산됩니다.",
      },
      {
        q: "2025년 인상된 JR 북규슈 3일권(15,000엔)과 모바일 산큐패스(8,000~10,000엔) 중 무엇이 좋나요?",
        a: "유후인+구마모토/나가사키/벳푸/모지코 중 2~3곳을 신칸센·유후인노모리 특급으로 빠르게 돈다면 JR 북규슈 3일권이 압도적으로 유리합니다. 반면 고속버스 중심 유후인+벳푸+다자이후·공항 직행버스 가성비 일정이라면 비연속 선택이 가능한 모바일 산큐패스가 정답입니다.",
      },
      {
        q: "JR 북규슈 패스로 후쿠오카공항 지하철이나 산요 신칸센(하카타↔고쿠라)을 탈 수 있나요?",
        a: "불가능합니다. 후쿠오카공항선은 시영지하철(260엔)이며, 하카타↔고쿠라 산요 신칸센은 JR 서일본 관할이라 탑승 불가입니다. 모지코·고쿠라는 JR 규슈 특급 소닉·키라메키 또는 쾌속을 이용하세요.",
      },
    ],
    stayFaq: [
      {
        q: "후쿠오카 첫 여행인데 하카타와 텐진, 나카스 중 어디가 가장 좋나요?",
        a: "유후인·벳푸·구마모토 근교 이동이나 1일 버스투어, 공항 5분 최단 동선이라면 하카타가 1순위입니다. 백화점·다이묘 쇼핑과 다자이후 중심이면 텐진, 하카타·텐진을 모두 누리며 대욕장 호텔을 원한다면 나카스·캐널시티가 최적입니다.",
      },
      {
        q: "유후인은 당일치기와 1박 료칸 분숙 중 무엇이 나은가요?",
        a: "2박3일 압축 일정이라면 당일치기나 1일 버스투어가 효율적이지만, 3박4일 이상이거나 부모님 효도·커플 힐링 여행이라면 1박을 유후인 료칸(조석식 포함)으로 분리해 새벽 긴린코 물안개와 노천온천을 즐기는 것이 만족도가 압도적으로 높습니다.",
      },
    ],
  },
};

export function getCityConfig(cityId: string): CityConfig {
  if (isSupportedCity(cityId)) {
    return CITY_CONFIGS[cityId];
  }
  return CITY_CONFIGS.osaka;
}

export const SHOPPING_CATALOG: ShoppingCatalog =
  shoppingCatalogRaw as ShoppingCatalog;
export const GUIDES: GuideArticle[] = (guidesRaw as { guides: GuideArticle[] })
  .guides;

const itemBySlug = new Map<string, ShoppingItem>(
  SHOPPING_CATALOG.items.map((item) => [item.slug, item])
);

export function getShoppingItem(slug: string): ShoppingItem | undefined {
  return itemBySlug.get(slug);
}

export function getAffiliate(refId: string): AffiliateEntry | undefined {
  return AFFILIATE_REGISTRY.items[refId];
}

export function buildHotelDeepLink(
  refId: string,
  hotelNameEn: string,
  opts?: { checkIn?: string; checkOut?: string; adults?: number }
): string {
  const entry = getAffiliate(refId);
  if (!entry) return "#";

  const url = new URL(entry.url);
  if (entry.provider === "trip") {
    url.searchParams.set("keyword", hotelNameEn);
    if (opts?.checkIn) url.searchParams.set("checkin", opts.checkIn);
    if (opts?.checkOut) url.searchParams.set("checkout", opts.checkOut);
    if (opts?.adults) url.searchParams.set("adult", String(opts.adults));
  } else if (entry.provider === "agoda") {
    if (opts?.checkIn) url.searchParams.set("checkIn", opts.checkIn);
    if (opts?.checkIn && opts?.checkOut) {
      const diffMs =
        new Date(opts.checkOut).getTime() - new Date(opts.checkIn).getTime();
      const los = Math.max(1, Math.round(diffMs / 86_400_000));
      if (Number.isFinite(los)) url.searchParams.set("los", String(los));
    }
    if (opts?.adults) url.searchParams.set("adults", String(opts.adults));
    url.searchParams.set("textToSearch", hotelNameEn);
  }
  return url.toString();
}

export function buildCoupangSearchLink(itemNameKo: string): string {
  const base = getAffiliate("coupang-search-base");
  const prefix = base ? base.url : "https://www.coupang.com/np/search?q=";
  return `${prefix}${encodeURIComponent(itemNameKo)}`;
}

export function formatKrw(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

export function formatJpy(amount: number): string {
  return `¥${Math.round(amount).toLocaleString("ko-KR")}`;
}
