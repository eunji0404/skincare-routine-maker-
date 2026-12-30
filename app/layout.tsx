import type { Metadata, Viewport } from "next";
import "@fontsource-variable/pretendard/index.css";
import "@fontsource/nanum-myeongjo/400.css";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { ExampleBar } from "@/components/example-bar";
import { usesSocialLogin } from "@/lib/access";
import { APP_LINE, APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: APP_LINE,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fdfaf7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="antialiased">
      <body>
        {/* 폰 너비를 기준으로 만들고, PC에서는 가운데에 폰 너비로 보여준다 */}
        <main className="mx-auto min-h-dvh max-w-md bg-paper pb-[calc(6rem+env(safe-area-inset-bottom))]">
          <ExampleBar />
          {children}
        </main>
        <BottomNav hasAccounts={usesSocialLogin()} />
      </body>
    </html>
  );
}
