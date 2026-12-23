import type { Metadata } from "next";
import { connection } from "next/server";
import { SafetyNotice } from "@/components/safety-notice";
import { Wall } from "@/components/wall";
import { canUseAi } from "@/lib/access";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { currentSlot } from "@/lib/date";
import { productStore } from "@/lib/products-db";
import { TodayForm } from "./today-form";

export const metadata: Metadata = { title: "오늘의 조합" };

// AI가 조합을 고르는 데 걸리는 시간 (초)
export const maxDuration = 60;

export default async function TodayPage() {
  await connection();
  const { date } = currentSlot();
  const [products, logs] = await Promise.all([
    productStore().then((store) => store.list()),
    dailyLogStore().then((store) => store.list()),
  ]);
  const symptoms = logs.find((log) => log.date === date)?.symptoms ?? [];
  const cleansers = products
    .filter((p) => p.category === "클렌징")
    .map(({ id, name, cleanser_type }) => ({ id, name, type: cleanser_type }));

  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">오늘 피부는 어때요?</h1>
        <p className="mt-1 pb-7 text-[15px] text-sub">여러 개를 골라도 돼요.</p>
      </Wall>
      <div className="px-6">
        <TodayForm
          symptoms={symptoms}
          cleansers={cleansers}
          products={products.map(({ id, name, category }) => ({ id, name, category }))}
        />
        {(await canUseAi()) && (
          <p className="mt-6 text-[13px] leading-relaxed text-sub">
            추천을 누르면 오늘 고른 피부 상태와 제품 이름, 발림감을 Google의
            AI(Gemini)로 보내요. 무료 키를 쓰는 동안에는 Google이 서비스를 개선하는
            데 쓸 수 있어요.
          </p>
        )}
        <SafetyNotice />
      </div>
    </>
  );
}
