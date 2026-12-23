import type { Metadata } from "next";
import { EmptyCard } from "@/components/empty-card";

export const metadata: Metadata = { title: "기록" };

export default function LogsPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">기록</h1>
      <div className="mt-4">
        <EmptyCard title="아직 기록이 없어요">
          밤에 바른 제품과 다음 날 아침 피부 상태를 남기면 날짜별로 볼 수
          있어요.
        </EmptyCard>
      </div>
    </>
  );
}
