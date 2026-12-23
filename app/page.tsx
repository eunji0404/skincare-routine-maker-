import Link from "next/link";
import { connection } from "next/server";
import { EmptyCard } from "@/components/empty-card";
import { SafetyNotice } from "@/components/safety-notice";
import { formatToday } from "@/lib/date";

export default async function HomePage() {
  // 빌드한 날이 아니라 접속한 날의 날짜가 나오게 한다
  await connection();

  return (
    <>
      <p className="text-sm text-sub">{formatToday()}</p>

      <section className="mt-4">
        <h1 className="text-2xl font-bold">액티브 기록판</h1>
        <div className="mt-4">
          <EmptyCard title="아직 기록이 없어요">
            레티노이드, AHA 같은 액티브를 쓴 기록이 쌓이면 마지막 사용일과 최근
            7일 사용 횟수가 여기에 보여요.
          </EmptyCard>
        </div>
      </section>

      <Link
        href="/today"
        className="mt-6 flex h-14 items-center justify-center rounded-2xl bg-accent font-semibold text-white"
      >
        오늘 피부 상태 고르기
      </Link>

      <SafetyNotice />
    </>
  );
}
