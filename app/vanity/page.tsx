import type { Metadata } from "next";
import { EmptyCard } from "@/components/empty-card";

export const metadata: Metadata = { title: "내 화장대" };

export default function VanityPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">내 화장대</h1>
      <div className="mt-4">
        <EmptyCard title="등록한 제품이 없어요">
          가지고 있는 제품을 등록하면 토너, 세럼, 크림처럼 종류별로 모아 볼 수
          있어요.
        </EmptyCard>
      </div>
      {/* 2단계에서 제품 등록 화면으로 연결한다 */}
      <button
        type="button"
        disabled
        className="mt-6 h-14 w-full rounded-2xl border border-line font-semibold text-sub"
      >
        제품 추가 (준비 중)
      </button>
    </>
  );
}
