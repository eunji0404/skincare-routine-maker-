"use client";

import { useState } from "react";
import {
  SKIN_STATES,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";

export function SkinStatePicker() {
  const [selected, setSelected] = useState<SkinState[]>([]);

  return (
    <>
      <div
        role="group"
        aria-label="오늘 피부 상태"
        className="mt-5 flex flex-wrap gap-2"
      >
        {SKIN_STATES.map((state) => {
          const on = selected.includes(state);
          return (
            <button
              key={state}
              type="button"
              aria-pressed={on}
              onClick={() => setSelected(toggleSkinState(selected, state))}
              className={`h-12 rounded-full border px-5 ${
                on
                  ? "border-accent bg-accent-soft font-semibold text-accent"
                  : "border-line bg-card"
              }`}
            >
              {state}
            </button>
          );
        })}
      </div>
      {/* 6단계에서 추천 기능으로 연결한다 */}
      <button
        type="button"
        disabled
        className="mt-6 h-14 w-full rounded-2xl border border-line font-semibold text-sub"
      >
        조합 추천받기 (준비 중)
      </button>
    </>
  );
}
