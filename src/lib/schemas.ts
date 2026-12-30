import { z } from "zod";

export const ExchangeRateSchema = z.object({
  jpyToKrw: z.number().positive(),
  usdToKrw: z.number().positive(),
  jpyToUsd: z.number().positive(),
  updatedAt: z.string(),
  source: z.string(),
  isFallback: z.boolean().optional(),
});

export type ExchangeRate = z.infer<typeof ExchangeRateSchema>;

export const AffiliateProviderSchema = z.enum([
  "trip",
  "agoda",
  "klook",
  "airalo",
  "coupang",
  "info",
]);

export const AffiliateEntrySchema = z.object({
  id: z.string().min(1),
  provider: AffiliateProviderSchema,
  title: z.string().min(1),
  url: z.string().url(),
  ctaLabel: z.string().min(1),
  cookieDays: z.number().int().nonnegative(),
  commissionNote: z.string(),
  badge: z.string().optional(),
  lastCheckedAt: z.string(),
});

export type AffiliateEntry = z.infer<typeof AffiliateEntrySchema>;

export const AffiliateRegistrySchema = z.object({
  version: z.string(),
  updatedAt: z.string(),
  items: z.record(z.string(), AffiliateEntrySchema),
});

export type AffiliateRegistry = z.infer<typeof AffiliateRegistrySchema>;

export const TransitNetworkSchema = z.enum([
  "osaka-metro",
  "private-osaka",
  "private-kansai",
  "jr",
  "airport-nankai",
  "airport-jr",
  "kyoto-subway",
  "tokyo-subway",
  "jr-tokyo",
  "jr-suburb",
  "yurikamome",
  "private-tokyo",
  "airport-keisei",
  "airport-keikyu",
  "airport-nex",
  "airport-monorail",
  "odakyu-hakone",
  "odakyu-kamakura",
  "hakone-odakyu",
  "fukuoka-subway",
  "private-kyushu",
  "kyushu-bus",
]);

export type TransitNetwork = z.infer<typeof TransitNetworkSchema>;

export const ZoneSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameShort: z.string(),
  region: z.string(),
  description: z.string(),
  primaryNetwork: TransitNetworkSchema,
  popular: z.boolean().optional(),
});

export type TransitZone = z.infer<typeof ZoneSchema>;

export const FareEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  fareJpy: z.number().int().nonnegative(),
  minutes: z.number().int().nonnegative(),
  network: TransitNetworkSchema,
  altJrFareJpy: z.number().int().nonnegative().optional(),
  altSubwayFareJpy: z.number().int().nonnegative().optional(),
  altBusFareJpy: z.number().int().nonnegative().optional(),
  note: z.string().optional(),
});

export type FareEdge = z.infer<typeof FareEdgeSchema>;

export const AttractionSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  zoneId: z.string(),
  regularPriceJpy: z.number().int().nonnegative(),
  includedInAmazingPass: z.boolean(),
  affiliateRefId: z.string().optional(),
  note: z.string().optional(),
});

export type Attraction = z.infer<typeof AttractionSchema>;

export const PassDefinitionSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  shortName: z.string(),
  priceJpy: z.number().int().positive(),
  validDays: z.number().int().positive(),
  mustBeConsecutive: z.boolean(),
  coveredNetworks: z.array(TransitNetworkSchema),
  excludedNetworks: z.array(TransitNetworkSchema),
  excludedZones: z.array(z.string()).optional(),
  coversAirportExpress: z.enum([
    "none",
    "haruka",
    "rapit",
    "nankai-local",
    "nex",
    "skyliner",
  ]),
  includesAmazingAttractions: z.boolean(),
  maxRegionScope: z.enum(["osaka", "kansai", "tokyo", "kanto", "fukuoka", "kyushu"]),
  affiliateRefId: z.string(),
  pros: z.array(z.string()),
  caveat: z.string(),
  lastVerifiedAt: z.string(),
});

export type PassDefinition = z.infer<typeof PassDefinitionSchema>;

export const PresetItinerarySchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  days: z.number().int().min(2).max(6),
  baseZoneId: z.string(),
  airportMode: z.string(),
  dayPlans: z.array(
    z.object({
      day: z.number().int().positive(),
      label: z.string(),
      spots: z.array(z.string()),
      attractions: z.array(z.string()),
    })
  ),
});

export type PresetItinerary = z.infer<typeof PresetItinerarySchema>;

export const ExpressFaresSchema = z
  .object({
    // Osaka / Kansai
    rapitDigitalOneWayJpy: z.number().int().positive().optional(),
    rapitRegularOneWayJpy: z.number().int().positive().optional(),
    rapitExpressSurchargeJpy: z.number().int().positive().optional(),
    harukaOneWayByZone: z
      .record(z.string(), z.number().int().positive())
      .optional(),
    harukaRegularOneWayByZone: z
      .record(z.string(), z.number().int().positive())
      .optional(),
    nankaiLocalKixToNambaJpy: z.number().int().positive().optional(),
    // Tokyo / Kanto
    skylinerDigitalOneWayJpy: z.number().int().positive().optional(),
    skylinerDigitalRoundTripJpy: z.number().int().positive().optional(),
    skylinerRegularOneWayJpy: z.number().int().positive().optional(),
    keiseiAccessExpressToUenoJpy: z.number().int().positive().optional(),
    keiseiAccessExpressToAsakusaJpy: z.number().int().positive().optional(),
    keiseiMainLineToUenoJpy: z.number().int().positive().optional(),
    nexForeignerRoundTripJpy: z.number().int().positive().optional(),
    nexRegularOneWayByZone: z
      .record(z.string(), z.number().int().positive())
      .optional(),
    hanedaMonorailToHamamatsuchoJpy: z.number().int().positive().optional(),
    hanedaKeikyuToShinagawaJpy: z.number().int().positive().optional(),
    hanedaKeikyuToGinzaJpy: z.number().int().positive().optional(),
    hanedaKeikyuToAsakusaJpy: z.number().int().positive().optional(),
    romancecarOneWaySupplementJpy: z.number().int().positive().optional(),
    // Fukuoka / Northern Kyushu
    subwayAirportToHakataJpy: z.number().int().positive().optional(),
    subwayAirportToNakasuJpy: z.number().int().positive().optional(),
    subwayAirportToTenjinJpy: z.number().int().positive().optional(),
    airportIntBusToHakataCashJpy: z.number().int().positive().optional(),
    airportIntBusToHakataIcJpy: z.number().int().positive().optional(),
    airportIntBusToTenjinCashJpy: z.number().int().positive().optional(),
    airportIntBusToTenjinIcJpy: z.number().int().positive().optional(),
    subwayOneDayPassJpy: z.number().int().positive().optional(),
    dazaifuNishitetsuOneWayJpy: z.number().int().positive().optional(),
    dazaifuTabitoBusOneWayJpy: z.number().int().positive().optional(),
    dazaifuYanagawaDigitalJpy: z.number().int().positive().optional(),
    dazaifuYanagawaPaperJpy: z.number().int().positive().optional(),
    yufuinNoMoriOneWayJpy: z.number().int().positive().optional(),
    yufuinHighwayBusOneWayJpy: z.number().int().positive().optional(),
    beppuSonicReservedOneWayJpy: z.number().int().positive().optional(),
    beppuSonicNonReservedOneWayJpy: z.number().int().positive().optional(),
    beppuHighwayBusOneWayJpy: z.number().int().positive().optional(),
    kumamotoShinkansenReservedOneWayJpy: z.number().int().positive().optional(),
    kumamotoShinkansenNonReservedOneWayJpy: z.number().int().positive().optional(),
    kumamotoHighwayBusOneWayJpy: z.number().int().positive().optional(),
    nagasakiKamomeReservedOneWayJpy: z.number().int().positive().optional(),
    nagasakiHighwayBusOneWayJpy: z.number().int().positive().optional(),
    mojikoJrLocalOneWayJpy: z.number().int().positive().optional(),
    mojikoJrSonicOneWayJpy: z.number().int().positive().optional(),
    jrNorthKyushu3dOfficialJpy: z.number().int().positive().optional(),
    jrNorthKyushu3dAgencyJpy: z.number().int().positive().optional(),
    jrNorthKyushu5dOfficialJpy: z.number().int().positive().optional(),
    jrNorthKyushu5dAgencyJpy: z.number().int().positive().optional(),
    jrPassOnlineSeatFeeResortJpy: z.number().int().positive().optional(),
    jrPassOnlineSeatFeeRegularJpy: z.number().int().positive().optional(),
  })
  .passthrough();

export type ExpressFares = z.infer<typeof ExpressFaresSchema>;

export const CityTransitDataSchema = z.object({
  cityId: z.string(),
  cityNameKo: z.string(),
  lastVerifiedAt: z.string(),
  expressFares: ExpressFaresSchema,
  zones: z.array(ZoneSchema),
  fareEdges: z.array(FareEdgeSchema),
  attractions: z.array(AttractionSchema),
  passes: z.array(PassDefinitionSchema),
  presets: z.array(PresetItinerarySchema),
});

export type CityTransitData = z.infer<typeof CityTransitDataSchema>;

// Backward-compatible aliases
export const OsakaTransitDataSchema = CityTransitDataSchema;
export type OsakaTransitData = CityTransitData;

export const CuratedHotelSchema = z.object({
  id: z.string(),
  zoneId: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  conceptTag: z.enum(["가성비", "평점 베스트", "대욕장·온천", "3~4인 가족룸"]),
  priceRangeKrw: z.object({
    min: z.number().int().positive(),
    max: z.number().int().positive(),
  }),
  budgetTier: z.enum(["budget", "mid", "premium"]),
  walkFromStationMin: z.number().int().positive(),
  stationNameKo: z.string(),
  hasOnsen: z.boolean(),
  familyFriendly: z.boolean(),
  quietScore: z.number().min(1).max(5),
  oneLineReason: z.string(),
  tripAffiliateRefId: z.string(),
  agodaAffiliateRefId: z.string(),
  lastVerifiedAt: z.string(),
});

export type CuratedHotel = z.infer<typeof CuratedHotelSchema>;

export const StayZoneProfileSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameKo: z.string(),
  tagline: z.string(),
  airportMinutes: z.number().int().positive(),
  airportRoute: z.string(),
  hanedaMinutes: z.number().int().positive().optional(),
  hanedaRoute: z.string().optional(),
  scores: z.object({
    airport: z.number().min(1).max(5),
    naritaAccess: z.number().min(1).max(5).optional(),
    hanedaAccess: z.number().min(1).max(5).optional(),
    nightlife: z.number().min(1).max(5),
    quiet: z.number().min(1).max(5),
    onsen: z.number().min(1).max(5),
    family: z.number().min(1).max(5),
    kyotoAccess: z.number().min(1).max(5).optional(),
    usjAccess: z.number().min(1).max(5).optional(),
    disneyAccess: z.number().min(1).max(5).optional(),
    kamakuraAccess: z.number().min(1).max(5).optional(),
    hakoneAccess: z.number().min(1).max(5).optional(),
    suburbAccess: z.number().min(1).max(5).optional(),
    themeParkAccess: z.number().min(1).max(5).optional(),
    shoppingAccess: z.number().min(1).max(5).optional(),
    yufuinAccess: z.number().min(1).max(5).optional(),
  }),
  pros: z.array(z.string()),
  cons: z.array(z.string()),
  bestFor: z.string(),
  donkiNearby: z.string(),
  editorialSummary: z.string(),
});

export type StayZoneProfile = z.infer<typeof StayZoneProfileSchema>;

export const CityStayDataSchema = z.object({
  cityId: z.string(),
  lastVerifiedAt: z.string(),
  zones: z.array(StayZoneProfileSchema),
  hotels: z.array(CuratedHotelSchema),
});

export type CityStayData = z.infer<typeof CityStayDataSchema>;

// Backward-compatible aliases
export const OsakaStayDataSchema = CityStayDataSchema;
export type OsakaStayData = CityStayData;

export const ShoppingCategorySchema = z.enum([
  "drugstore",
  "whiskey",
  "snack",
  "fashion",
  "beauty",
  "hobby",
]);

export type ShoppingCategory = z.infer<typeof ShoppingCategorySchema>;

export const ShoppingItemSchema = z.object({
  slug: z.string().min(1),
  nameKo: z.string().min(1),
  nameJa: z.string().min(1),
  category: ShoppingCategorySchema,
  consumptionTaxRate: z.union([z.literal(0.08), z.literal(0.1)]),
  jpPriceTaxExcluded: z.number().int().positive(),
  jpPriceTaxIncluded: z.number().int().positive(),
  jpPriceSource: z.string(),
  krRefPriceRange: z.object({
    min: z.number().int().positive(),
    max: z.number().int().positive(),
    median: z.number().int().positive(),
  }),
  krRefSource: z.string(),
  customsCategory: z.enum(["general", "alcohol", "perfume", "tobacco"]),
  alcoholVolumeMl: z.number().int().nonnegative(),
  perfumeVolumeMl: z.number().int().nonnegative(),
  isTaxFreeEligible: z.boolean(),
  customsProhibited: z.boolean().optional(),
  prohibitedReason: z.string().optional(),
  onlineRetailAvailableInKr: z.boolean().optional(),
  storeChannel: z.enum([
    "donki-drug",
    "liquor",
    "department",
    "airport-df",
    "specialty",
  ]),
  recommendedStores: z.array(z.string()).min(1),
  editorialTip: z.string().min(20),
  faq: z
    .array(
      z.object({
        q: z.string(),
        a: z.string(),
      })
    )
    .min(1),
  affiliateRefId: z.string(),
  popularRank: z.number().int().positive().optional(),
  lastVerifiedAt: z.string(),
});

export type ShoppingItem = z.infer<typeof ShoppingItemSchema>;

export const ShoppingCatalogSchema = z.object({
  lastVerifiedAt: z.string(),
  items: z.array(ShoppingItemSchema).min(50),
});

export type ShoppingCatalog = z.infer<typeof ShoppingCatalogSchema>;

export const GuideArticleSchema = z.object({
  slug: z.string(),
  section: z.enum(["pass", "stay"]),
  cityId: z.string(),
  title: z.string(),
  description: z.string(),
  summaryVerdict: z.string(),
  updatedAt: z.string(),
  readMinutes: z.number().int().positive(),
  sections: z.array(
    z.object({
      heading: z.string(),
      body: z.string(),
      bullets: z.array(z.string()).optional(),
    })
  ),
  faq: z.array(
    z.object({
      q: z.string(),
      a: z.string(),
    })
  ),
  ctaAffiliateIds: z.array(z.string()),
});

export type GuideArticle = z.infer<typeof GuideArticleSchema>;

export const GuideCatalogSchema = z.object({
  guides: z.array(GuideArticleSchema),
});

// Strict runtime validation schema for URL shared state (?s=...) and localStorage
export const YenFitSharedStateSchema = z.object({
  v: z.literal(1),
  city: z.enum(["osaka", "tokyo", "fukuoka"]).default("osaka"),
  days: z.number().int().min(2).max(14),
  adults: z.number().int().min(1).max(20),
  baseZoneId: z.string().min(1).max(32),
  airportMode: z.string().min(1).max(32),
  dayPlans: z
    .array(
      z.object({
        day: z.number().int().min(1).max(14),
        label: z.string().max(60).optional(),
        spots: z.array(z.string().max(40)).max(15),
        attractions: z.array(z.string().max(40)).max(15),
      })
    )
    .max(14),
  stayPerNightKrw: z.number().int().min(0).max(10_000_000),
  foodTier: z.enum(["budget", "standard", "gourmet"]),
  refundMethod: z.enum(["card", "card_fee_1", "airport_cash"]),
  basket: z
    .array(
      z.object({
        slug: z.string().min(1).max(80),
        qty: z.number().int().min(1).max(99),
        customJpTaxIncludedJpy: z
          .number()
          .int()
          .min(50)
          .max(5_000_000)
          .optional(),
      })
    )
    .max(200),
  checkedItems: z.array(z.string().max(40)).max(30),
  customRate100Jpy: z.number().min(400).max(2500).optional(),
});
