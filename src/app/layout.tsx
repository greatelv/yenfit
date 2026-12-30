import type { Metadata, Viewport } from "next";
import { Geist_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { YenFitProvider } from "@/components/YenFitProvider";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { FloatingYenCalc } from "@/components/FloatingYenCalc";
import { SITE_NAME, SITE_URL } from "@/lib/data";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — 2026 일본 여행 교통패스·숙소·사후환급 쇼핑 계산기`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "엔저든 엔고든 일본 여행에서 가장 돈 아끼는 선택을 30초 만에 계산하세요. 오사카·도쿄·후쿠오카 교통패스 일차별 본전 계산기, 동선 숙소 매칭, 2026.11 일본 신 사후환급제 한·일 쇼핑 가격비교까지 무료 제공.",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "엔핏 YenFit — 일본 여행·쇼핑 손익 계산기",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-default.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1D4ED8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${notoSansKr.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <YenFitProvider>
          <AppHeader />
          <main className="flex-1">{children}</main>
          <AppFooter />
          <FloatingYenCalc />
        </YenFitProvider>
      </body>
    </html>
  );
}
