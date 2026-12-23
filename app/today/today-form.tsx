"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import { ChoiceRow } from "@/components/choice-row";
import type { ProductChoice } from "@/components/routine-editor";
import { statesFrom, type Symptom } from "@/lib/daily-log";
import {
  SKIN_STATES,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";
import { recommend, type Recommendation } from "./actions";
import { RoutineResult } from "./routine-result";

const HINTS: Record<SkinState, string> = {
  건조: "당기거나 푸석해요",
  번들거림: "유분이 많이 올라와요",
  예민: "따갑거나 붉어져요",
  트러블: "뾰루지가 났어요",
  괜찮음: "평소와 같아요",
};

type Cleanser = { id: string; name: string; type: string | null };

export function TodayForm({
  symptoms,
  cleansers,
  products,
}: {
  /** 오늘 아침 피부에 난 것. 피부 상태를 미리 골라 두는 데 쓴다. */
  symptoms: Symptom[];
  cleansers: Cleanser[];
  products: ProductChoice[];
}) {
  const [skinStates, setSkinStates] = useState<SkinState[]>(() => statesFrom(symptoms));
  const [usedCleansers, setUsedCleansers] = useState<string[]>([]);
  const [waterOnly, setWaterOnly] = useState(false);
  const [result, setResult] = useState<Recommendation>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  function handleRecommend() {
    setError(undefined);
    startTransition(async () => {
      const answer = await recommend({
        states: skinStates,
        cleanserIds: usedCleansers,
        waterOnly,
      }).catch(() => ({
        error: "연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.",
      }));
      if ("error" in answer) setError(answer.error);
      else setResult(answer.result);
    });
  }

  return (
    <>
      {symptoms.length > 0 && (
        <p className="py-4 text-[15px] leading-relaxed text-sub">
          아침에 남긴 기록({symptoms.join(", ")})을 보고 미리 골라 뒀어요. 지금과
          다르면 바꿔 주세요.
        </p>
      )}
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
        저녁 클렌징은 뭘로 해요?
      </h2>
      <p className="mt-1 text-[15px] leading-relaxed text-sub">
        {cleansers.length > 0 ? (
          "두 번 씻으면 둘 다 골라요. 모르면 비워 두세요."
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
        className="-mx-6 mt-5 border-t border-line"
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

      {error && (
        <p role="alert" className="mt-6 text-center text-rest">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={handleRecommend}
        className={`mt-8 ${primaryButton}`}
      >
        {pending ? "고르는 중" : result ? "다시 추천받기" : "조합 추천받기"}
      </button>
      <div ref={resultRef} className="scroll-mt-2">
        {result && (
          // 새로 추천받으면 지금 바를 루틴부터 다시 보여 준다
          <RoutineResult key={JSON.stringify(result)} result={result} products={products} />
        )}
      </div>
    </>
  );
}
