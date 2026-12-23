import type { Metadata } from "next";
import { Wall } from "@/components/wall";
import { UnlockForm } from "./unlock-form";

export const metadata: Metadata = { title: "내 화장대 열기" };

export default function UnlockPage() {
  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">내 화장대 열기</h1>
        <p className="mt-2 pb-7 leading-relaxed text-sub">
          화장대 주인만 열 수 있어요. 예시 화장대는 비밀번호 없이 쓸 수 있어요.
        </p>
      </Wall>
      <div className="px-6 pt-7">
        <UnlockForm />
      </div>
    </>
  );
}
