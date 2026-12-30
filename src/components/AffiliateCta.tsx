"use client";

import { ExternalLink } from "lucide-react";
import { getAffiliate } from "@/lib/data";
import { trackAffiliateClick } from "@/lib/share-state";

interface AffiliateCardProps {
  refId: string;
  source: string;
  customUrl?: string;
  customLabel?: string;
  customTitle?: string;
  variant?: "primary" | "secondary" | "compact";
}

const PROVIDER_STYLES: Record<
  string,
  { badgeBg: string; badgeText: string; btnClass: string; name: string }
> = {
  trip: {
    badgeBg: "bg-blue-100",
    badgeText: "text-blue-800",
    btnClass: "bg-blue-700 text-white hover:bg-blue-800",
    name: "Trip.com",
  },
  agoda: {
    badgeBg: "bg-slate-100",
    badgeText: "text-slate-700",
    btnClass:
      "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    name: "Agoda",
  },
  klook: {
    badgeBg: "bg-orange-100",
    badgeText: "text-orange-800",
    btnClass: "bg-orange-600 text-white hover:bg-orange-700",
    name: "Klook",
  },
  airalo: {
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-800",
    btnClass: "bg-emerald-600 text-white hover:bg-emerald-700",
    name: "Airalo eSIM",
  },
  coupang: {
    badgeBg: "bg-rose-100",
    badgeText: "text-rose-800",
    btnClass: "bg-rose-600 text-white hover:bg-rose-700",
    name: "쿠팡",
  },
  info: {
    badgeBg: "bg-slate-100",
    badgeText: "text-slate-700",
    btnClass: "bg-slate-800 text-white hover:bg-slate-900",
    name: "안내",
  },
};

export function AffiliateCard({
  refId,
  source,
  customUrl,
  customLabel,
  customTitle,
  variant = "primary",
}: AffiliateCardProps) {
  const entry = getAffiliate(refId);
  if (!entry) return null;

  const style = PROVIDER_STYLES[entry.provider] ?? PROVIDER_STYLES.info;
  const href = customUrl ?? entry.url;
  const label = customLabel ?? entry.ctaLabel;
  const title = customTitle ?? entry.title;

  const onClick = () => {
    trackAffiliateClick({
      partner: entry.provider,
      refId: entry.id,
      source,
    });
  };

  if (variant === "compact") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={onClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${style.btnClass}`}
      >
        <span>{label}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    );
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${style.badgeBg} ${style.badgeText}`}
          >
            {style.name}
          </span>
          {entry.badge ? (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {entry.badge}
            </span>
          ) : null}
        </div>
        <h4 className="mt-2 text-sm font-bold leading-snug text-slate-900">
          {title}
        </h4>
      </div>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={onClick}
        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
          variant === "secondary"
            ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            : style.btnClass
        }`}
      >
        <span>{label}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    </div>
  );
}
