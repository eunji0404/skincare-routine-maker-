"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈" },
  { href: "/vanity", label: "내 화장대" },
  { href: "/today", label: "오늘의 조합" },
  { href: "/logs", label: "기록" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 mx-auto max-w-md bg-paper pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex justify-between px-3">
        {TABS.map((tab) => {
          // 홈은 정확히 "/"일 때만, 나머지는 하위 화면에서도 켜진 상태로 둔다
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 min-w-14 items-center justify-center px-3 text-[15px] ${
                  active ? "emph text-ink" : "text-sub"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
