import { Info } from "lucide-react";

export function DisclosureBar({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-lg border border-slate-200 bg-slate-50/90 text-slate-600 ${
        compact ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-xs"
      }`}
    >
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p className="leading-relaxed">
          이 페이지는 쿠팡 파트너스 및 여행 제휴(트립닷컴·아고다·클룩·Airalo)
          활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수
          있습니다(이용자 추가 비용 없음). 모든 손익 계산 결과는 중립적 요금
          데이터에 기반합니다.
        </p>
      </div>
    </div>
  );
}

/**
 * Editorial-only manual AdSense container.
 * Sprint 1 H-4 fix: Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT is configured,
 * preventing Google AdSense "under construction / empty ad slot" rejection during review.
 */
export function ManualEditorialAdSlot({ slotId }: { slotId: string }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  if (!client) return null;

  return (
    <aside
      aria-label="스폰서 광고 영역"
      className="my-8 min-h-[100px] overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-center"
    >
      <ins
        className="adsbygoogle block"
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
