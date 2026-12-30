"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈", icon: "M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" },
  { href: "/vanity", label: "내 화장대",
    // 스포이드 병
    icon: "M10.5 7V4.5a1.5 1.5 0 0 1 3 0V7M9 7h6v3H9zM9.5 10c-2 .6-3 1.8-3 3.6V19a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-5.4c0-1.8-1-3-3-3.6M6.5 15h11" },
  { href: "/today", label: "오늘의 조합",
    icon: "M4.5 7.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13.5 7.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M4.5 16.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13.5 16.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0" },
  { href: "/logs", label: "기록",
    icon: "M9 5H6v15.5h12V5h-3M9 3.5h6V7H9zM9 11.5h6M9 15.5h4" },
];

// 로그인하지 않았으면 이 화면이 로그인 화면으로 보낸다
const ACCOUNT_TAB = { href: "/account", label: "내 계정",
  icon: "M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20.5c0-4 3.2-6 7.5-6s7.5 2 7.5 6z" };

/** hasAccounts: 소셜 로그인을 켰는지. 켜지 않았으면 계정이 없으니 내 계정 탭을 뺀다. */
export function BottomNav({ hasAccounts }: { hasAccounts: boolean }) {
  const pathname = usePathname();
  const tabs = hasAccounts ? [...TABS, ACCOUNT_TAB] : TABS;

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex justify-between px-2">
        {tabs.map((tab) => {
          // 홈은 "/"와 액티브 화면에서, 나머지는 하위 화면에서도 켜진 상태로 둔다
          const active =
            tab.href === "/"
              ? pathname === "/" || pathname.startsWith("/actives/")
              : pathname === tab.href ||
                (tab === ACCOUNT_TAB && pathname === "/login") || pathname.startsWith(`${tab.href}/`);

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-17 min-w-14 flex-col items-center justify-center gap-1 px-0.5 whitespace-nowrap text-[13px] ${
                  active ? "emph text-cocoa" : "text-sub"
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill={active ? "currentColor" : "none"}
                  fillOpacity=".22"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={tab.icon} />
                </svg>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
