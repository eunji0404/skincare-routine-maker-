"use client";

import { useState, useTransition } from "react";
import { removeUse } from "../actions";

/** 잘못 누른 기록을 지운다 */
export function RemoveUseButton({ id, label }: { id: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${label} 기록 지우기`}
      onClick={() =>
        startTransition(async () => {
          setFailed(Boolean((await removeUse(id)).error));
        })
      }
      className={`h-12 shrink-0 pl-3 text-[15px] ${failed ? "text-rest" : "text-sub"}`}
    >
      {pending ? "지우는 중" : failed ? "다시 지우기" : "지우기"}
    </button>
  );
}
