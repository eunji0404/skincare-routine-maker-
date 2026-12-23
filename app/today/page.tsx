import type { Metadata } from "next";
import { SafetyNotice } from "@/components/safety-notice";
import { SkinStatePicker } from "./skin-state-picker";

export const metadata: Metadata = { title: "오늘의 조합" };

export default function TodayPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">오늘 피부는 어때요?</h1>
      <p className="mt-1 text-sm text-sub">여러 개를 골라도 돼요.</p>
      <SkinStatePicker />
      <SafetyNotice />
    </>
  );
}
