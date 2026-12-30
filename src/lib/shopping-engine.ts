import type { ExchangeRate, ShoppingItem } from "./schemas";

export type RefundMethod = "card" | "card_fee_1" | "airport_cash";
export type StoreChannel =
  | "donki-drug"
  | "liquor"
  | "department"
  | "airport-df"
  | "specialty";

export const STORE_CHANNEL_META: Record<
  StoreChannel,
  { label: string; shortLabel: string; isInstantDutyFree: boolean }
> = {
  "donki-drug": {
    label: "돈키호테·드럭스토어",
    shortLabel: "돈키·드럭",
    isInstantDutyFree: false,
  },
  liquor: {
    label: "리쿼샵·주류점",
    shortLabel: "리쿼샵",
    isInstantDutyFree: false,
  },
  department: {
    label: "백화점·플래그십",
    shortLabel: "백화점",
    isInstantDutyFree: false,
  },
  "airport-df": {
    label: "공항 출국장 면세점",
    shortLabel: "공항 면세",
    isInstantDutyFree: true,
  },
  specialty: {
    label: "전문점·기념품·가전",
    shortLabel: "전문점",
    isInstantDutyFree: false,
  },
};

export interface BasketEntry {
  slug: string;
  qty: number;
  customJpTaxIncludedJpy?: number;
}

export interface ItemComparison {
  item: ShoppingItem;
  effectiveJpTaxIncludedJpy: number;
  effectiveJpTaxExcludedJpy: number;
  taxAmountJpy: number;
  netJpPaidJpyWithRefund: number;
  netJpPaidKrwWithRefund: number;
  netJpPaidKrwNoRefund: number;
  krRefMedianKrw: number;
  savingsKrwWithRefund: number;
  savingsPctWithRefund: number;
  verdict: "buy_japan" | "similar" | "buy_korea" | "prohibited";
  verdictLabel: string;
}

export interface StoreChannelSummary {
  channel: StoreChannel;
  label: string;
  shortLabel: string;
  isInstantDutyFree: boolean;
  itemQty: number;
  taxIncludedJpy: number;
  taxExcludedJpy: number;
  isQualified: boolean;
  shortfallJpy: number;
  netRefundJpy: number;
  upfrontPayJpy: number;
}

export interface BasketSummary {
  itemCount: number;
  totalQty: number;
  eligibleTaxExcludedJpy: number;
  eligibleTaxIncludedJpy: number;
  nonEligibleTaxIncludedJpy: number;
  totalUpfrontPayJpy: number;
  totalUpfrontPayKrw: number;
  isTaxFreeQualified: boolean;
  shortfallForTaxFreeJpy: number;
  grossRefundJpy: number;
  refundFeeRate: number;
  refundFeeJpy: number;
  netRefundJpy: number;
  netRefundKrw: number;
  netFinalCostJpy: number;
  netFinalCostKrw: number;
  totalKrRefKrw: number;
  totalSavingsKrw: number;
  hasMixedStoreTypes: boolean;
  channelBreakdowns: StoreChannelSummary[];
  customs: {
    generalGoodsUsd: number;
    generalLimitUsd: number;
    isGeneralOverLimit: boolean;
    alcoholMl: number;
    alcoholUsd: number;
    alcoholLimitMl: number;
    alcoholLimitUsd: number;
    isAlcoholOverLimit: boolean;
    perfumeMl: number;
    perfumeLimitMl: number;
    isPerfumeOverLimit: boolean;
    warnings: string[];
  };
}

export const REFUND_FEE_RATES: Record<
  RefundMethod,
  { rate: number; label: string; desc: string }
> = {
  card: {
    rate: 0,
    label: "신용카드·모바일 환급 (수수료 0%)",
    desc: "돈키호테 등 직영/무수수료 환급 기준 (가장 추천)",
  },
  card_fee_1: {
    rate: 0.01,
    label: "카드 환급 대행사 (수수료 약 1%)",
    desc: "일부 백화점·외부 대행사 수수료 공제 시",
  },
  airport_cash: {
    rate: 0.03,
    label: "공항 현금 수령 (수수료 약 3% 가정)",
    desc: "공항 창구 현금 환급 시 대행사 수수료 발생",
  },
};

export function resolveStoreChannel(item: ShoppingItem): StoreChannel {
  if (item.storeChannel) return item.storeChannel;
  const s0 = item.recommendedStores[0] ?? "";
  if (s0.includes("공항")) return "airport-df";
  if (item.category === "whiskey") return "liquor";
  if (item.category === "drugstore") return "donki-drug";
  if (s0.includes("백화점") || s0.includes("한큐") || s0.includes("포터")) {
    return "department";
  }
  return "specialty";
}

export function compareSingleItem(
  item: ShoppingItem,
  fx: ExchangeRate,
  refundMethod: RefundMethod = "card",
  customTaxIncludedJpy?: number
): ItemComparison {
  const effectiveJpTaxIncludedJpy =
    customTaxIncludedJpy &&
    Number.isFinite(customTaxIncludedJpy) &&
    customTaxIncludedJpy > 0
      ? Math.round(customTaxIncludedJpy)
      : item.jpPriceTaxIncluded;

  const effectiveJpTaxExcludedJpy = Math.floor(
    effectiveJpTaxIncludedJpy / (1 + item.consumptionTaxRate)
  );
  const taxAmountJpy = effectiveJpTaxIncludedJpy - effectiveJpTaxExcludedJpy;
  const channel = resolveStoreChannel(item);
  const isInstantDf = STORE_CHANNEL_META[channel].isInstantDutyFree;
  const feeRate = isInstantDf ? 0 : REFUND_FEE_RATES[refundMethod].rate;

  const netRefundJpy = item.isTaxFreeEligible
    ? Math.max(0, Math.round(taxAmountJpy - effectiveJpTaxIncludedJpy * feeRate))
    : 0;

  const netJpPaidJpyWithRefund = effectiveJpTaxIncludedJpy - netRefundJpy;
  const netJpPaidKrwWithRefund = Math.round(
    netJpPaidJpyWithRefund * fx.jpyToKrw
  );
  const netJpPaidKrwNoRefund = Math.round(
    effectiveJpTaxIncludedJpy * fx.jpyToKrw
  );

  const krRefMedianKrw = item.krRefPriceRange.median;
  const savingsKrwWithRefund = krRefMedianKrw - netJpPaidKrwWithRefund;
  const savingsPctWithRefund = Math.round(
    (savingsKrwWithRefund / krRefMedianKrw) * 100
  );

  let verdict: ItemComparison["verdict"];
  let verdictLabel: string;

  if (item.customsProhibited) {
    verdict = "prohibited";
    verdictLabel = "국내 반입 금지 성분 (구매 주의)";
  } else if (
    (savingsKrwWithRefund >= 3000 && savingsPctWithRefund >= 20) ||
    (krRefMedianKrw < 5000 &&
      savingsPctWithRefund >= 35 &&
      savingsKrwWithRefund >= 800)
  ) {
    verdict = "buy_japan";
    verdictLabel = `일본 구매 추천 (${savingsPctWithRefund}% 저렴)`;
  } else if (savingsKrwWithRefund <= 1500) {
    verdict = "buy_korea";
    verdictLabel = "한국 구매 추천 (무겁게 사지 마세요)";
  } else {
    verdict = "similar";
    verdictLabel = "가격 비슷 (짐 여유 있을 때만)";
  }

  return {
    item,
    effectiveJpTaxIncludedJpy,
    effectiveJpTaxExcludedJpy,
    taxAmountJpy,
    netJpPaidJpyWithRefund,
    netJpPaidKrwWithRefund,
    netJpPaidKrwNoRefund,
    krRefMedianKrw,
    savingsKrwWithRefund,
    savingsPctWithRefund,
    verdict,
    verdictLabel,
  };
}

interface ChannelAccum {
  qty: number;
  eligIncl8: number;
  eligIncl10: number;
  nonEligIncl: number;
  genElig8: number;
  genElig10: number;
  genNonElig: number;
  alcElig10: number;
  alcNonElig: number;
}

export function calculateBasketSummary(
  entries: BasketEntry[],
  catalogMap: Map<string, ShoppingItem>,
  fx: ExchangeRate,
  refundMethod: RefundMethod = "card"
): BasketSummary {
  const safeMethod: RefundMethod =
    refundMethod in REFUND_FEE_RATES ? refundMethod : "card";
  const refundFeeRate = REFUND_FEE_RATES[safeMethod].rate;

  let itemCount = 0;
  let totalQty = 0;
  let totalKrRefKrw = 0;
  let alcoholMl = 0;
  let perfumeMl = 0;

  const channelMap = new Map<StoreChannel, ChannelAccum>();
  const getAccum = (ch: StoreChannel): ChannelAccum => {
    let acc = channelMap.get(ch);
    if (!acc) {
      acc = {
        qty: 0,
        eligIncl8: 0,
        eligIncl10: 0,
        nonEligIncl: 0,
        genElig8: 0,
        genElig10: 0,
        genNonElig: 0,
        alcElig10: 0,
        alcNonElig: 0,
      };
      channelMap.set(ch, acc);
    }
    return acc;
  };

  for (const entry of entries) {
    if (!Number.isFinite(entry.qty) || entry.qty <= 0) continue;
    const qty = Math.min(99, Math.trunc(entry.qty));
    const item = catalogMap.get(entry.slug);
    if (!item || item.customsProhibited) continue;

    itemCount += 1;
    totalQty += qty;

    const unitTaxIncl =
      entry.customJpTaxIncludedJpy &&
      Number.isFinite(entry.customJpTaxIncludedJpy) &&
      entry.customJpTaxIncludedJpy > 0
        ? Math.round(entry.customJpTaxIncludedJpy)
        : item.jpPriceTaxIncluded;
    const lineTaxIncl = unitTaxIncl * qty;

    const ch = resolveStoreChannel(item);
    const acc = getAccum(ch);
    acc.qty += qty;

    if (item.isTaxFreeEligible) {
      if (item.consumptionTaxRate === 0.08) acc.eligIncl8 += lineTaxIncl;
      else acc.eligIncl10 += lineTaxIncl;
    } else {
      acc.nonEligIncl += lineTaxIncl;
    }

    totalKrRefKrw += item.krRefPriceRange.median * qty;

    if (item.customsCategory === "alcohol") {
      alcoholMl += item.alcoholVolumeMl * qty;
      if (item.isTaxFreeEligible) acc.alcElig10 += lineTaxIncl;
      else acc.alcNonElig += lineTaxIncl;
    } else if (item.customsCategory === "perfume") {
      perfumeMl += item.perfumeVolumeMl * qty;
    } else if (item.customsCategory !== "tobacco") {
      if (item.isTaxFreeEligible) {
        if (item.consumptionTaxRate === 0.08) acc.genElig8 += lineTaxIncl;
        else acc.genElig10 += lineTaxIncl;
      } else {
        acc.genNonElig += lineTaxIncl;
      }
    }
  }

  // Evaluate 5,000 JPY threshold INDEPENDENTLY per store channel (Sprint 5 accuracy upgrade!)
  // Airport Duty-Free (airport-df) is instant tax-free with 0 threshold and 0 refund fee.
  let eligibleTaxIncludedJpy = 0;
  let eligibleTaxExcludedJpy = 0;
  let nonEligibleTaxIncludedJpy = 0;
  let totalUpfrontPayJpy = 0;
  let grossRefundJpy = 0;
  let refundFeeJpy = 0;
  let netRefundJpy = 0;
  let generalGoodsJpy = 0;
  let alcoholJpy = 0;

  const channelBreakdowns: StoreChannelSummary[] = [];

  for (const [channel, acc] of channelMap.entries()) {
    const meta = STORE_CHANNEL_META[channel];
    const chEligIncl = acc.eligIncl8 + acc.eligIncl10;
    const chEligExcl =
      Math.floor(acc.eligIncl8 / 1.08) + Math.floor(acc.eligIncl10 / 1.1);

    eligibleTaxIncludedJpy += chEligIncl;
    eligibleTaxExcludedJpy += chEligExcl;
    nonEligibleTaxIncludedJpy += acc.nonEligIncl;

    const isQualified = meta.isInstantDutyFree
      ? chEligExcl > 0
      : chEligExcl >= 5000;
    const shortfallJpy = meta.isInstantDutyFree
      ? 0
      : isQualified
        ? 0
        : Math.max(0, 5000 - chEligExcl);

    const chGrossRefund = isQualified ? chEligIncl - chEligExcl : 0;
    const chFee =
      isQualified && !meta.isInstantDutyFree
        ? Math.round(chEligIncl * refundFeeRate)
        : 0;
    const chNetRefund = Math.max(0, chGrossRefund - chFee);

    // Airport Duty-Free pays tax-excluded directly at checkout; city stores pay upfront tax-included!
    const chUpfrontPay = meta.isInstantDutyFree
      ? chEligExcl + acc.nonEligIncl
      : chEligIncl + acc.nonEligIncl;

    totalUpfrontPayJpy += chUpfrontPay;
    grossRefundJpy += meta.isInstantDutyFree ? 0 : chGrossRefund;
    refundFeeJpy += chFee;
    netRefundJpy += meta.isInstantDutyFree ? 0 : chNetRefund;

    // Customs valuation reflects actual net amount paid in this channel
    generalGoodsJpy += isQualified
      ? Math.floor(acc.genElig8 / 1.08) +
        Math.floor(acc.genElig10 / 1.1) +
        acc.genNonElig
      : acc.genElig8 + acc.genElig10 + acc.genNonElig;

    alcoholJpy += isQualified
      ? Math.floor(acc.alcElig10 / 1.1) + acc.alcNonElig
      : acc.alcElig10 + acc.alcNonElig;

    channelBreakdowns.push({
      channel,
      label: meta.label,
      shortLabel: meta.shortLabel,
      isInstantDutyFree: meta.isInstantDutyFree,
      itemQty: acc.qty,
      taxIncludedJpy: chEligIncl + acc.nonEligIncl,
      taxExcludedJpy: chEligExcl,
      isQualified,
      shortfallJpy,
      netRefundJpy: meta.isInstantDutyFree ? chEligIncl - chEligExcl : chNetRefund,
      upfrontPayJpy: chUpfrontPay,
    });
  }

  // City channels determine overall qualification / minimum shortfall
  const cityChannels = channelBreakdowns.filter((c) => !c.isInstantDutyFree);
  const anyQualified = channelBreakdowns.some((c) => c.isQualified);
  const minCityShortfall =
    cityChannels.length > 0
      ? Math.min(...cityChannels.map((c) => c.shortfallJpy))
      : 0;

  const isTaxFreeQualified = anyQualified;
  const shortfallForTaxFreeJpy = isTaxFreeQualified ? 0 : minCityShortfall;

  const totalUpfrontPayKrw = Math.round(totalUpfrontPayJpy * fx.jpyToKrw);
  const netRefundKrw = Math.round(netRefundJpy * fx.jpyToKrw);
  const netFinalCostJpy = totalUpfrontPayJpy - netRefundJpy;
  const netFinalCostKrw = Math.round(netFinalCostJpy * fx.jpyToKrw);
  const totalSavingsKrw = totalKrRefKrw - netFinalCostKrw;

  const jpyToUsd = fx.jpyToUsd || fx.jpyToKrw / fx.usdToKrw;
  const exactGeneralUsd = generalGoodsJpy * jpyToUsd;
  const exactAlcoholUsd = alcoholJpy * jpyToUsd;

  const generalLimitUsd = 800;
  const alcoholLimitMl = 2000;
  const alcoholLimitUsd = 400;
  const perfumeLimitMl = 100;

  const isGeneralOverLimit = exactGeneralUsd > generalLimitUsd;
  const isAlcoholOverLimit =
    alcoholMl > alcoholLimitMl || exactAlcoholUsd > alcoholLimitUsd;
  const isPerfumeOverLimit = perfumeMl > perfumeLimitMl;

  const generalGoodsUsd = isGeneralOverLimit
    ? Math.ceil(exactGeneralUsd)
    : Math.round(exactGeneralUsd);
  const alcoholUsd = isAlcoholOverLimit
    ? Math.ceil(exactAlcoholUsd)
    : Math.round(exactAlcoholUsd);

  const warnings: string[] = [];
  if (isGeneralOverLimit) {
    warnings.push(
      `일반 물품 합계(약 $${generalGoodsUsd})가 한국 입국 기본 면세 한도($800)를 초과했습니다. 자진신고 시 관세 30% 감면(미신고 적발 시 40% 가산세).`
    );
  }
  if (isAlcoholOverLimit) {
    warnings.push(
      `주류 합계(${(alcoholMl / 1000).toFixed(2)}L · 약 $${alcoholUsd})가 별도 주류 면세 한도(총 2L 이하 & $400 이하, 병 수 제한 없음)를 초과했습니다.`
    );
  }
  if (isPerfumeOverLimit) {
    warnings.push(
      `향수 합계(${perfumeMl}mL)가 한국 입국 별도 면세 한도(100mL 이하)를 초과했습니다.`
    );
  }

  return {
    itemCount,
    totalQty,
    eligibleTaxExcludedJpy,
    eligibleTaxIncludedJpy,
    nonEligibleTaxIncludedJpy,
    totalUpfrontPayJpy,
    totalUpfrontPayKrw,
    isTaxFreeQualified,
    shortfallForTaxFreeJpy,
    grossRefundJpy,
    refundFeeRate,
    refundFeeJpy,
    netRefundJpy,
    netRefundKrw,
    netFinalCostJpy,
    netFinalCostKrw,
    totalKrRefKrw,
    totalSavingsKrw,
    hasMixedStoreTypes: channelBreakdowns.length > 1,
    channelBreakdowns,
    customs: {
      generalGoodsUsd,
      generalLimitUsd,
      isGeneralOverLimit,
      alcoholMl,
      alcoholUsd,
      alcoholLimitMl,
      alcoholLimitUsd,
      isAlcoholOverLimit,
      perfumeMl,
      perfumeLimitMl,
      isPerfumeOverLimit,
      warnings,
    },
  };
}
