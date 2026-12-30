import type { MetadataRoute } from "next";
import {
  GUIDES,
  isSupportedCity,
  SHOPPING_CATALOG,
  SITE_URL,
  SUPPORTED_CITIES,
} from "@/lib/data";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-30");

  const cityHubPages: MetadataRoute.Sitemap = SUPPORTED_CITIES.flatMap(
    (city) => [
      {
        url: `${SITE_URL}/pass/${city}/`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.95,
      },
      {
        url: `${SITE_URL}/stay/${city}/`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.95,
      },
    ]
  );

  const corePages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    ...cityHubPages,
    { url: `${SITE_URL}/shopping/`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/tax-free-2026/`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/budget/`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about/`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/disclaimer/`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/privacy/`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const guidePages: MetadataRoute.Sitemap = GUIDES.filter((g) =>
    isSupportedCity(g.cityId)
  ).map((g) => ({
    url: `${SITE_URL}/${g.section}/${g.cityId}/${g.slug}/`,
    lastModified: new Date(g.updatedAt),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const shoppingPages: MetadataRoute.Sitemap = SHOPPING_CATALOG.items.map(
    (item) => ({
      url: `${SITE_URL}/shopping/${item.slug}/`,
      lastModified: new Date(item.lastVerifiedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    })
  );

  return [...corePages, ...guidePages, ...shoppingPages];
}
