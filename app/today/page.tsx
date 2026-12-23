import type { Metadata } from "next";
import { SafetyNotice } from "@/components/safety-notice";
import { ShelfBoard, Wall } from "@/components/wall";
import { SkinStatePicker } from "./skin-state-picker";

export const metadata: Metadata = { title: "오늘의 조합" };

export default function TodayPage() {
  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">오늘 피부는 어때요?</h1>
        <p className="mt-1 pb-7 text-[15px] text-sub">여러 개를 골라도 돼요.</p>
      </Wall>
      <ShelfBoard />
      <div className="px-6">
        <SkinStatePicker />
        <SafetyNotice />
      </div>
    </>
  );
}
