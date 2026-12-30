import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white pb-24 pt-10 md:pb-10">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-xs font-black text-white">
                ¥
              </span>
              <span className="text-base font-extrabold text-slate-900">
                엔핏 (YenFit)
              </span>
            </div>
            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-slate-600">
              엔저든 엔고든 일본 여행과 현지 쇼핑에서 가장 합리적인 선택을 숫자로
              계산해 주는 중립 의사결정 플랫폼입니다. 불필요한 패스 구매를 막고,
              2026년 11월 신(新) 사후환급제 기준에 맞춘 정확한 실구매가를
              안내합니다.
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
              ※ 환율 기준은 Frankfurter(ECB) 참조 기준이며 한국 시중은행
              매매기준율·카드 수수료와 소폭 차이가 날 수 있습니다. 모든 요금·가격
              계산은 여행 계획 참고용입니다.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              핵심 계산기
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/pass/osaka/" className="hover:text-blue-700">
                  오사카 교통패스 본전 계산기
                </Link>
              </li>
              <li>
                <Link href="/pass/tokyo/" className="hover:text-blue-700">
                  도쿄 교통패스 본전 계산기
                </Link>
              </li>
              <li>
                <Link href="/pass/fukuoka/" className="hover:text-blue-700">
                  후쿠오카·규슈 교통패스 본전 계산기
                </Link>
              </li>
              <li>
                <Link href="/stay/osaka/" className="hover:text-blue-700">
                  오사카 동선 숙소 권역 매칭기
                </Link>
              </li>
              <li>
                <Link href="/stay/tokyo/" className="hover:text-blue-700">
                  도쿄 동선 숙소 권역 매칭기
                </Link>
              </li>
              <li>
                <Link href="/stay/fukuoka/" className="hover:text-blue-700">
                  후쿠오카·유후인 동선 숙소 매칭기
                </Link>
              </li>
              <li>
                <Link href="/shopping/" className="hover:text-blue-700">
                  한·일 쇼핑 가격비교 & 면세 바구니
                </Link>
              </li>
              <li>
                <Link href="/tax-free-2026/" className="hover:text-blue-700">
                  2026.11 신 사후환급제 가이드
                </Link>
              </li>
              <li>
                <Link href="/budget/" className="hover:text-blue-700">
                  총예산 리포트 & 카톡 공유
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              운영 원칙 & 고지
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/about/" className="hover:text-blue-700">
                  데이터 검증 기준 및 중립성 선언
                </Link>
              </li>
              <li>
                <Link href="/disclaimer/" className="hover:text-blue-700">
                  제휴 마케팅 고지 및 면책 조항
                </Link>
              </li>
              <li>
                <Link href="/privacy/" className="hover:text-blue-700">
                  개인정보처리방침 (무회원 설계)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5 text-[11px] text-slate-400 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 YenFit. All rights reserved.</span>
          <span>
            본 사이트는 제휴 마케팅 활동의 일환으로 일정액의 수수료를 제공받을 수
            있습니다(구매자 추가 비용 없음).
          </span>
        </div>
      </div>
    </footer>
  );
}
