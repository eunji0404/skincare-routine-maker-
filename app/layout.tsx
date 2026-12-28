import type { Metadata, Viewport } from "next";
import "@fontsource-variable/pretendard/index.css";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { ExampleBar } from "@/components/example-bar";
import { isOwner, usesSocialLogin } from "@/lib/access";

export const metadata: Metadata = {
  title: "내 화장대",
  description: "가진 화장품으로 오늘 피부에 맞는 조합을 고르고 기록하는 앱",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8ecea",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="antialiased">
      <body>
        {/* 폰 너비를 기준으로 만들고, PC에서는 가운데에 폰 너비로 보여준다 */}
        <main className="mx-auto min-h-dvh max-w-md bg-paper pb-[calc(6rem+env(safe-area-inset-bottom))]">
          <ExampleBar />
          {children}
        </main>
        {/* 로그인 화면에서는 갈 수 있는 곳이 없으니 메뉴를 뺀다 */}
        {(await isOwner()) && <BottomNav hasAccounts={usesSocialLogin()} />}
      </body>
    </html>
  );
}
