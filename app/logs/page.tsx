import type { Metadata } from "next";
import { connection } from "next/server";
import { ShelfBoard, Wall } from "@/components/wall";
import { lastSevenDays } from "@/lib/date";

export const metadata: Metadata = { title: "기록" };

export default async function LogsPage() {
  await connection();
  const days = lastSevenDays();

  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">기록</h1>
        <p className="mt-1 text-[15px] text-sub">최근 7일</p>
        <ol className="-mx-2 mt-8 grid grid-cols-7 pb-6 text-center">
          {days.map(({ weekday, day }, i) => {
            const today = i === days.length - 1;
            return (
              <li key={day} aria-current={today ? "date" : undefined}>
                <p className="text-sm text-sub">{weekday}</p>
                <p
                  className={`mx-auto mt-2 flex size-10 items-center justify-center rounded-full text-lg ${
                    today ? "bg-ink text-white" : ""
                  }`}
                >
                  {day}
                </p>
              </li>
            );
          })}
        </ol>
      </Wall>
      <ShelfBoard />
      <div className="px-6 pt-8">
        <h2 className="emph text-xl">아직 남긴 기록이 없어요</h2>
        <p className="mt-2 leading-relaxed text-sub">
          밤에 바른 제품과 다음 날 아침 피부 상태를 남기면 날짜별로 볼 수
          있어요.
        </p>
      </div>
    </>
  );
}
