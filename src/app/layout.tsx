import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "통합 주문·출장·수리 관제 시스템",
  description: "카페24, 스마트스토어, 쿠팡 윙 통합 주문 관리, 출장 장착, 수리, AS 및 영상 자동화",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen flex flex-col">
        <header className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
            <Link href="/admin" className="font-bold text-base tracking-tight flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400" />
              통합 관제 스코어보드
            </Link>
            <nav className="flex items-center gap-2 text-xs sm:text-sm">
              <Link href="/admin" className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 transition">
                관리자 (/admin)
              </Link>
              <Link href="/field" className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 transition">
                현장 (/field)
              </Link>
              <Link href="/c/install/demo-install-token" className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 transition">
                고객-출장
              </Link>
              <Link href="/c/repair/demo-repair-token" className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 transition">
                고객-수리
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
