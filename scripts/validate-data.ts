import fs from "fs";
import path from "path";
import {
  AffiliateRegistrySchema,
  CityStayDataSchema,
  CityTransitDataSchema,
  ExchangeRateSchema,
  GuideCatalogSchema,
  ShoppingCatalogSchema,
} from "../src/lib/schemas";

const dataDir = path.join(process.cwd(), "src", "data");
const CITIES_TO_VALIDATE = ["osaka", "tokyo", "fukuoka"] as const;

function readJson(filename: string) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, filename), "utf8"));
}

function main() {
  const fx = ExchangeRateSchema.parse(readJson("fx-fallback.json"));
  const affiliates = AffiliateRegistrySchema.parse(readJson("affiliates.json"));
  const shopping = ShoppingCatalogSchema.parse(readJson("shopping-items.json"));
  const guides = GuideCatalogSchema.parse(readJson("guides.json"));

  const affiliateIds = new Set(Object.keys(affiliates.items));
  for (const aff of Object.values(affiliates.items)) {
    if (/%/.test(aff.commissionNote)) {
      throw new Error(
        `Commission % leaked into client-bundled affiliate ${aff.id}: ${aff.commissionNote}`
      );
    }
    if (aff.badge && /쿠키/.test(aff.badge)) {
      throw new Error(
        `Internal cookie jargon leaked into UI badge on ${aff.id}: ${aff.badge}`
      );
    }
    if (/최저가/.test(aff.title) || /최저가/.test(aff.ctaLabel)) {
      throw new Error(
        `Prohibited "최저가" wording found on affiliate ${aff.id}`
      );
    }
  }
  const stayZoneSlugsByCity = new Map<string, Set<string>>();

  let totalZones = 0;
  let totalPasses = 0;
  let totalHotels = 0;

  for (const city of CITIES_TO_VALIDATE) {
    const transit = CityTransitDataSchema.parse(
      readJson(`${city}-transit.json`)
    );
    const stay = CityStayDataSchema.parse(readJson(`${city}-stay.json`));

    if (transit.cityId !== city) {
      throw new Error(
        `cityId mismatch in ${city}-transit.json: expected ${city}, got ${transit.cityId}`
      );
    }
    if (stay.cityId !== city) {
      throw new Error(
        `cityId mismatch in ${city}-stay.json: expected ${city}, got ${stay.cityId}`
      );
    }

    const zoneIds = new Set(transit.zones.map((z) => z.id));
    const attractionIds = new Set(transit.attractions.map((a) => a.id));
    const stayZoneIds = new Set(stay.zones.map((z) => z.id));
    const stayZoneSlugs = new Set(stay.zones.map((z) => z.slug));
    stayZoneSlugsByCity.set(city, stayZoneSlugs);

    if (zoneIds.size !== transit.zones.length) {
      throw new Error(`Duplicate zone id in ${city}-transit.json`);
    }
    if (stayZoneIds.size !== stay.zones.length) {
      throw new Error(`Duplicate zone id in ${city}-stay.json`);
    }
    if (stayZoneSlugs.size !== stay.zones.length) {
      throw new Error(`Duplicate zone slug in ${city}-stay.json`);
    }

    for (const pass of transit.passes) {
      if (!affiliateIds.has(pass.affiliateRefId)) {
        throw new Error(
          `[${city}] Missing affiliateRefId in pass ${pass.id}: ${pass.affiliateRefId}`
        );
      }
      for (const ez of pass.excludedZones ?? []) {
        if (!zoneIds.has(ez)) {
          throw new Error(
            `[${city}] Unknown excludedZone in pass ${pass.id}: ${ez}`
          );
        }
      }
    }

    for (const attr of transit.attractions) {
      if (!zoneIds.has(attr.zoneId)) {
        throw new Error(
          `[${city}] Unknown zoneId in attraction ${attr.id}: ${attr.zoneId}`
        );
      }
      if (attr.affiliateRefId && !affiliateIds.has(attr.affiliateRefId)) {
        throw new Error(
          `[${city}] Missing affiliateRefId in attraction ${attr.id}: ${attr.affiliateRefId}`
        );
      }
    }

    for (const preset of transit.presets) {
      if (!zoneIds.has(preset.baseZoneId)) {
        throw new Error(
          `[${city}] Unknown baseZoneId in preset ${preset.id}: ${preset.baseZoneId}`
        );
      }
      for (const dp of preset.dayPlans) {
        for (const s of dp.spots) {
          if (!zoneIds.has(s)) {
            throw new Error(
              `[${city}] Unknown spot in preset ${preset.id}: ${s}`
            );
          }
        }
        for (const a of dp.attractions) {
          if (!attractionIds.has(a)) {
            throw new Error(
              `[${city}] Unknown attraction in preset ${preset.id}: ${a}`
            );
          }
        }
      }
    }

    for (const edge of transit.fareEdges) {
      if (!zoneIds.has(edge.from) || !zoneIds.has(edge.to)) {
        throw new Error(
          `[${city}] Unknown zone in fareEdge: ${edge.from} -> ${edge.to}`
        );
      }
    }

    const seenHotelIds = new Set<string>();
    for (const hotel of stay.hotels) {
      if (seenHotelIds.has(hotel.id)) {
        throw new Error(`[${city}] Duplicate hotel id: ${hotel.id}`);
      }
      seenHotelIds.add(hotel.id);
      if (!stayZoneIds.has(hotel.zoneId)) {
        throw new Error(
          `[${city}] Unknown zoneId in hotel ${hotel.id}: ${hotel.zoneId}`
        );
      }
      if (
        !affiliateIds.has(hotel.tripAffiliateRefId) ||
        !affiliateIds.has(hotel.agodaAffiliateRefId)
      ) {
        throw new Error(`[${city}] Missing hotel affiliateRefId: ${hotel.id}`);
      }
      if (hotel.priceRangeKrw.min > hotel.priceRangeKrw.max) {
        throw new Error(`[${city}] Invalid hotel price range: ${hotel.id}`);
      }
    }

    totalZones += transit.zones.length;
    totalPasses += transit.passes.length;
    totalHotels += stay.hotels.length;
  }

  const seenSlugs = new Set<string>();
  for (const item of shopping.items) {
    if (seenSlugs.has(item.slug)) {
      throw new Error(`Duplicate shopping item slug: ${item.slug}`);
    }
    seenSlugs.add(item.slug);
    if (!affiliateIds.has(item.affiliateRefId)) {
      throw new Error(
        `Missing affiliateRefId in shopping item ${item.slug}: ${item.affiliateRefId}`
      );
    }
    if (
      !(
        item.krRefPriceRange.min <= item.krRefPriceRange.median &&
        item.krRefPriceRange.median <= item.krRefPriceRange.max
      )
    ) {
      throw new Error(`Invalid krRefPriceRange order on ${item.slug}`);
    }
    if (item.customsCategory === "alcohol" && item.alcoholVolumeMl <= 0) {
      throw new Error(`Missing alcoholVolumeMl on alcohol item ${item.slug}`);
    }
    if (item.customsCategory === "perfume" && item.perfumeVolumeMl <= 0) {
      throw new Error(`Missing perfumeVolumeMl on perfume item ${item.slug}`);
    }
    const expectedIncl = Math.round(
      item.jpPriceTaxExcluded * (1 + item.consumptionTaxRate)
    );
    if (Math.abs(expectedIncl - item.jpPriceTaxIncluded) > 5) {
      throw new Error(
        `Tax math mismatch on ${item.slug}: excl=${item.jpPriceTaxExcluded}, rate=${item.consumptionTaxRate}, incl=${item.jpPriceTaxIncluded}`
      );
    }
  }

  const seenGuideKeys = new Set<string>();
  for (const g of guides.guides) {
    const key = `${g.section}:${g.cityId}:${g.slug}`;
    if (seenGuideKeys.has(key)) {
      throw new Error(`Duplicate guide key: ${key}`);
    }
    seenGuideKeys.add(key);
    for (const affId of g.ctaAffiliateIds) {
      if (!affiliateIds.has(affId)) {
        throw new Error(`Missing guide affiliateRefId (${key}): ${affId}`);
      }
    }
    if (g.section === "stay") {
      const citySlugs = stayZoneSlugsByCity.get(g.cityId);
      if (citySlugs && !citySlugs.has(g.slug)) {
        throw new Error(
          `Stay guide slug '${g.slug}' has no matching zone in ${g.cityId}-stay.json`
        );
      }
    }
  }

  console.log(
    `[validate-data] OK! Cities=${CITIES_TO_VALIDATE.join(",")} | FX=${fx.jpyToKrw} | Affiliates=${affiliateIds.size} | Zones=${totalZones} | Passes=${totalPasses} | Hotels=${totalHotels} | ShoppingItems=${shopping.items.length} | Guides=${guides.guides.length}`
  );
}

main();
