"use client";

import { useState } from "react";
import { pendingButton } from "@/components/button-style";
import {
  SKIN_STATES,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";

const HINTS: Record<SkinState, string> = {
  건조: "당기거나 푸석해요",
  번들거림: "유분이 많이 올라와요",
  예민: "따갑거나 붉어져요",
  트러블: "뾰루지가 났어요",
  괜찮음: "평소와 같아요",
};

export function SkinStatePicker() {
  const [selected, setSelected] = useState<SkinState[]>([]);

  return (
    <>
      <div role="group" aria-label="오늘 피부 상태" className="-mx-6">
        {SKIN_STATES.map((state) => {
          const on = selected.includes(state);
          return (
            <button
              key={state}
              type="button"
              aria-pressed={on}
              onClick={() => setSelected(toggleSkinState(selected, state))}
              className={`flex h-17 w-full items-center border-b border-shelf px-6 text-left -outline-offset-2 ${
                on ? "bg-wall" : ""
              }`}
            >
              <span className={`w-28 text-xl ${on ? "emph" : ""}`}>
                {state}
              </span>
              <span className="flex-1 text-sm text-sub">{HINTS[state]}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={`size-6 ${on ? "" : "invisible"}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 12.5l5.5 5.5L20 7" />
              </svg>
            </button>
          );
        })}
      </div>
      {/* 6단계에서 추천 기능으로 연결한다 */}
      <button type="button" disabled className={`mt-8 ${pendingButton}`}>
        조합 추천받기 (준비 중)
      </button>
    </>
  );
}
