"use client";

import { useOptimistic, useState, useTransition } from "react";
import { recordFeedback } from "@/app/logs/actions";
import { Orb } from "./orb";
import {
  FULL_NOTICE,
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
  later = false,
  orb = false,
}: {
  date: string;
  /** 이미 남긴 상태 */
  states: SkinState[];
  /** 화면을 읽어 주는 기능에 알려 줄 이름 */
  label: string;
  /** 그날 처음 고른 상태가 이미 있어서, 바뀐 상태로 따로 남길 때 */
  later?: boolean;
  /** 홈처럼 위에 구슬을 두고 다섯 개를 한 줄에 놓는다 */
  orb?: boolean;
}) {
  // 처음 열 때만 정한다. 저녁에 처음 고르는 중이면 여러 개를 이어서 고를 수 있어야 한다.
  const [asLater] = useState(later);
  const [shown, setShown] = useOptimistic(states);
  const [error, setError] = useState<string>();
  const [full, setFull] = useState(false);
  const [pending, startTransition] = useTransition();

  function handlePick(state: SkinState) {
    const next = toggleSkinState(shown, state);
    setFull(next === shown);
    if (next === shown) return;
    startTransition(async () => {
      setShown(next);
      const result = await recordFeedback({ date, states: next, later: asLater }).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      setError(result.error);
    });
  }

  return (
    <>
      {orb && <Orb states={shown} className="mx-auto w-40" />}
      <div
        role="group"
        aria-label={label}
        className={orb ? "relative -mx-2 mt-6 flex justify-between" : "mt-3 flex flex-wrap gap-2"}
      >
        {SKIN_STATES.map((state) => {
          const on = shown.includes(state);
          return (
            <button
              key={state}
              type="button"
              aria-pressed={on}
              disabled={pending}
              onClick={() => handlePick(state)}
              className={
                orb
                  ? "flex h-11 items-center"
                  : `h-12 grow rounded-full px-5 ${on ? "bg-cocoa text-white" : "bg-blush"}`
              }
            >
              {orb ? (
                <span
                  className={`rounded-full px-3.5 py-1.5 text-[15px] ${on ? "bg-cocoa text-white" : ""}`}
                >
                  {SKIN_WORDS[state].short}
                </span>
              ) : (
                SKIN_WORDS[state].label
              )}
            </button>
          );
        })}
      </div>
      {full && (
        <p role="status" className="mt-2 text-[15px] text-sub">
          {FULL_NOTICE}
        </p>
      )}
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
