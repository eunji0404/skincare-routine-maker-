import Link from "next/link";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { primaryButton } from "@/components/button-style";
import { SafetyNotice } from "@/components/safety-notice";
import { Shelf, Wall } from "@/components/wall";
import { formatToday } from "@/lib/date";
import type { Look } from "@/lib/look";
import { defaultLook } from "@/lib/product";

// 5단계에서 실제 기록(마지막 사용일, 7일 횟수, 쉬는 날)으로 바꾼다
const ACTIVES: { name: string; look: Look }[] = [
  { name: "레티노이드", look: defaultLook("기타") },
  { name: "AHA", look: defaultLook("토너") },
  { name: "비타민C", look: defaultLook("세럼") },
];

export default async function HomePage() {
  // 빌드한 날이 아니라 접속한 날의 날짜가 나오게 한다
  await connection();

  return (
    <>
      <Wall>
        <p className="text-[15px] text-sub">{formatToday()}</p>
        <h1 className="emph mt-2 text-[29px] leading-snug tracking-tight">
          오늘은
          <br />
          무엇을 바를까요?
        </h1>
        <div className="-mx-2 relative z-10 mt-14 grid grid-cols-3 items-end justify-items-center">
          {ACTIVES.map(({ name, look }) => (
            <Bottle key={name} look={look} className="h-auto max-w-full" />
          ))}
        </div>
      </Wall>
      <div className="-mt-3">
        <Shelf />
      </div>

      <div className="px-6">
        <h2 className="sr-only">액티브 기록판</h2>
        <ul className="-mx-2 mt-5 grid grid-cols-3 text-center">
          {ACTIVES.map(({ name }) => (
            <li key={name}>
              <p className="emph text-[17px]">{name}</p>
              <p className="mt-1 text-sm text-sub">아직 기록 없음</p>
            </li>
          ))}
        </ul>
        <Link href="/today" className={`mt-9 ${primaryButton}`}>
          오늘 피부 상태 고르기
        </Link>
        <SafetyNotice />
      </div>
    </>
  );
}
