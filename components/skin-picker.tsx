"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { recordFeedback } from "@/app/logs/actions";
import {
  labelsOf,
  SKIN_STATES,
  SKIN_WORDS,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";

/** 피부 상태를 눌러서 바로 남긴다. 고른 것을 다시 누르면 지워진다. */
export function SkinPicker({
  date,
  states,
  label,
  settled = false,
}: {
  date: string;
  /** 이미 남긴 상태 */
  states: SkinState[];
  /** 화면을 읽어 주는 기능에 알려 줄 이름 */
  label: string;
  /** 이미 남긴 것을 한 줄로만 보여 준다. 저녁에 다시 골라 아침 기록을 덮어쓰지 않게 한다. */
  settled?: boolean;
}) {
  // 처음 열 때만 정한다. 저녁에 처음 고르는 중이면 여러 개를 이어서 고를 수 있어야 한다.
  const [closed] = useState(settled && states.length > 0);
  const [shown, setShown] = useOptimistic(states);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handlePick(state: SkinState) {
    const next = toggleSkinState(shown, state);
    startTransition(async () => {
      setShown(next);
      const result = await recordFeedback({ date, states: next }).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      setError(result.error);
    });
  }

  if (closed) {
    return (
      <div className="mt-3">
        <p className="emph text-lg">{labelsOf(states)}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-sub">
          지금은 다르다면 오늘의 조합에서 바꿔 주세요. 이 기록은 그대로 남아요.
        </p>
        <Link
          href={`/logs?day=${date}`}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          기록 고치기
        </Link>
      </div>
    );
  }

  return (
    <>
      <div role="group" aria-label={label} className="mt-3 flex flex-wrap gap-2">
        {SKIN_STATES.map((state) => {
          const on = shown.includes(state);
          return (
            <button
              key={state}
              type="button"
              aria-pressed={on}
              disabled={pending}
              onClick={() => handlePick(state)}
              className={`h-12 grow rounded-full px-5 ${on ? "bg-rose text-white" : "bg-blush"}`}
            >
              {SKIN_WORDS[state].label}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[15px] text-rest">
          {error}
        </p>
      )}
      {(shown.includes("트러블") || shown.includes("예민")) && (
        <p role="status" className="mt-3 text-[15px] leading-relaxed">
          심하거나 오래가면 피부과 상담을 받아 보세요. 약을 바르고 있다면 처방받은
          곳이나 약국에 물어보세요.
        </p>
      )}
    </>
  );
}
