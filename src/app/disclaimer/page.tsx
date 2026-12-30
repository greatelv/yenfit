import type { Metadata } from "next";
import { SITE_URL } from "@/lib/data";

export const metadata: Metadata = {
  title: "제휴 마케팅 고지 및 면책 조항",
  description:
    "엔핏(YenFit)의 공정거래위원회 추천·보증심사 지침 준수 고지 및 환율·요금·가격 정보 면책 조항입니다.",
  alternates: { canonical: `${SITE_URL}/disclaimer/` },
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-sm leading-relaxed text-slate-700">
        <h1 className="text-2xl font-black text-slate-900">
          제휴 마케팅 고지 및 면책 조항
        </h1>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            1. 경제적 이해관계 고지 (공정거래위원회 지침 준수)
          </h2>
          <p className="mt-1.5">
            엔핏(YenFit)은 무료 계산기 서비스의 지속적인 운영을 위해
            트립닷컴(Trip.com), 아고다(Agoda), 클룩(Klook), Airalo eSIM,
            쿠팡 파트너스 등 제휴 마케팅 프로그램에 참여하고 있습니다. 사이트 내
            제휴 링크를 통해 예약·구매가 이루어질 경우 운영자에게 일정액의
            수수료가 지급될 수 있으며, 이로 인해 이용자에게 추가 비용이 발생하지
            않습니다.
          </p>
        </section>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            2. 가격·환율·면세 정보 면책
          </h2>
          <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
            <li>
              표시되는 환율은 Frankfurter(ECB) 참조 환율 기준이며, 실제 결제
              시점의 은행 고시 매매기준율 및 카드사 해외결제 수수료와 차이가
              발생할 수 있습니다.
            </li>
            <li>
              일본 매장별 판매가·재고·면세 환급 대행사 수수료 및 국내 시중
              참고가는 시점에 따라 변동될 수 있으므로 최종 결제 전 판매처의
              실시간 가격을 반드시 확인하시기 바랍니다.
            </li>
            <li>
              통관·검역(의약품 성분, 식품 검역, 주류·휴대품 과세)에 관한 최종
              판단은 대한민국 관세청 및 일본 세관의 최신 법령을 따릅니다.
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
