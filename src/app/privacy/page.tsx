import type { Metadata } from "next";
import { SITE_URL } from "@/lib/data";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "엔핏(YenFit)은 회원가입과 서버 DB 저장 없이 브라우저 로컬 스토리지만 사용하는 무회원 서비스입니다.",
  alternates: { canonical: `${SITE_URL}/privacy/` },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-sm leading-relaxed text-slate-700">
        <h1 className="text-2xl font-black text-slate-900">개인정보처리방침</h1>
        <p>
          엔핏(YenFit)은 이용자의 개인정보를 소중히 여기며,{" "}
          <strong>회원가입·로그인·서버 데이터베이스 저장을 전혀 운영하지 않는</strong>{" "}
          무회원(No-Auth, No-DB) 구조로 설계되었습니다.
        </p>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            1. 수집하는 개인정보 항목
          </h2>
          <p className="mt-1.5">
            엔핏은 성명, 이메일, 전화번호, 결제정보 등 개인을 식별할 수 있는
            정보를 직접 수집하거나 서버에 저장하지 않습니다. 이용자가 입력한
            여행 일정·쇼핑 바구니·체크리스트는 오직 이용자 본인의 브라우저{" "}
            <code>localStorage</code>에만 저장되며, 공유 기능 사용 시 압축된 URL
            문자열 형태로만 전달됩니다.
          </p>
        </section>
        <section>
          <h2 className="text-base font-extrabold text-slate-900">
            2. 쿠키 및 분석·광고 도구 이용 안내
          </h2>
          <p className="mt-1.5">
            서비스 품질 개선 및 무료 운영을 위해 Google Analytics 4, Microsoft
            Clarity, Google AdSense 등 제3자 분석·광고 도구의 쿠키가 사용될 수
            있습니다. 이용자는 웹 브라우저 설정을 통해 쿠키 저장을 거부하거나
            삭제할 수 있습니다.
          </p>
        </section>
      </article>
    </div>
  );
}
