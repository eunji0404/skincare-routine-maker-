"use client";

import { primaryButton } from "@/components/button-style";

/** 화면을 불러오다 문제가 생겼을 때 */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="px-6 pt-24">
      <h1 className="title text-2xl">화면을 불러오지 못했어요</h1>
      <p className="mt-2 leading-relaxed text-sub">
        인터넷 연결을 확인하고 다시 열어 주세요.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className={`mt-8 ${primaryButton}`}
      >
        다시 열기
      </button>
    </div>
  );
}
