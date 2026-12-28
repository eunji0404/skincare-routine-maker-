"use client";

import { useState, useTransition } from "react";
import { leave } from "./actions";

/** 실수로 탈퇴하지 않게 한 번 더 물어본다 */
export function LeaveButton() {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="mt-2 h-12 w-full text-sub"
      >
        회원 탈퇴
      </button>
    );
  }

  return (
    <div className="mt-6 text-center">
      <p role="alert">
        {error ?? "제품과 기록이 모두 지워지고 되돌릴 수 없어요. 탈퇴할까요?"}
      </p>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" onClick={() => setAsking(false)} className="h-12 px-6 text-sub">
          그대로 두기
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await leave();
              if (result?.error) setError(result.error);
            })
          }
          className="emph h-12 px-6 text-rest"
        >
          {pending ? "지우는 중" : "탈퇴하기"}
        </button>
      </div>
    </div>
  );
}
