"use client";

import Link from "next/link";
import { useState } from "react";
import { pendingButton } from "@/components/button-style";
import {
  SKIN_STATES,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";
import { ChoiceRow } from "./choice-row";

const HINTS: Record<SkinState, string> = {
  건조: "당기거나 푸석해요",
  번들거림: "유분이 많이 올라와요",
  예민: "따갑거나 붉어져요",
  트러블: "뾰루지가 났어요",
  괜찮음: "평소와 같아요",
};

type Cleanser = { id: string; name: string; type: string | null };

export function TodayForm({ cleansers }: { cleansers: Cleanser[] }) {
  const [skinStates, setSkinStates] = useState<SkinState[]>([]);
  const [usedCleansers, setUsedCleansers] = useState<string[]>([]);
  const [waterOnly, setWaterOnly] = useState(false);

  return (
    <>
      <div role="group" aria-label="오늘 피부 상태" className="-mx-6">
        {SKIN_STATES.map((state) => (
          <ChoiceRow
            key={state}
            label={state}
            hint={HINTS[state]}
            on={skinStates.includes(state)}
            onToggle={() => setSkinStates(toggleSkinState(skinStates, state))}
          />
        ))}
      </div>

      <h2 id="cleansing" className="emph mt-10 text-2xl tracking-tight">
        클렌징은 뭘로 했어요?
      </h2>
      <p className="mt-1 text-[15px] leading-relaxed text-sub">
        {cleansers.length > 0 ? (
          "두 번 씻었으면 둘 다 골라요."
        ) : (
          <>
            내 화장대에 클렌징을 등록하면 여기서 고를 수 있어요.{" "}
            <Link
              href={`/vanity/new?category=${encodeURIComponent("클렌징")}`}
              className="text-ink underline underline-offset-4"
            >
              클렌징 등록하기
            </Link>
          </>
        )}
      </p>
      <div
        role="group"
        aria-labelledby="cleansing"
        className="-mx-6 mt-5 border-t border-shelf"
      >
        {cleansers.map(({ id, name, type }) => (
          <ChoiceRow
            key={id}
            label={name}
            hint={type ?? ""}
            on={usedCleansers.includes(id)}
            onToggle={() => {
              setWaterOnly(false);
              setUsedCleansers(
                usedCleansers.includes(id)
                  ? usedCleansers.filter((used) => used !== id)
                  : [...usedCleansers, id],
              );
            }}
          />
        ))}
        <ChoiceRow
          label="물로만"
          hint="클렌징 제품을 안 썼어요"
          on={waterOnly}
          onToggle={() => {
            setWaterOnly(!waterOnly);
            setUsedCleansers([]);
          }}
        />
      </div>

      {/* 6단계에서 추천 기능으로 연결한다 */}
      <button type="button" disabled className={`mt-8 ${pendingButton}`}>
        조합 추천받기 (준비 중)
      </button>
    </>
  );
}
