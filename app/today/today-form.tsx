"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import { ChoiceRow } from "@/components/choice-row";
import type { ProductChoice } from "@/components/routine-editor";
import {
  FULL_NOTICE,
  labelsOf,
  SKIN_STATES,
  SKIN_WORDS,
  toggleSkinState,
  type SkinState,
} from "@/lib/skin-states";
import { recommend, type Recommendation } from "./actions";
import { RoutineResult } from "./routine-result";

type Cleanser = { id: string; name: string; type: string | null };

export function TodayForm({
  chosen,
  cleansers,
  products,
}: {
  /** 홈에서 이미 고른 오늘 피부 상태. 있으면 다시 묻지 않는다. */
  chosen: SkinState[];
  cleansers: Cleanser[];
  products: ProductChoice[];
}) {
  const [skinStates, setSkinStates] = useState(chosen);
  const [full, setFull] = useState(false);
  const [asking, setAsking] = useState(chosen.length === 0);
  const [usedCleansers, setUsedCleansers] = useState<string[]>([]);
  const [waterOnly, setWaterOnly] = useState(false);
  const [result, setResult] = useState<Recommendation>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  function handlePick(state: SkinState) {
    const next = toggleSkinState(skinStates, state);
    setFull(next === skinStates);
    setSkinStates(next);
  }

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
      else {
        setResult(answer.result);
        setAsking(false);
      }
    });
  }

  return (
    <>
      {asking ? (
        <>
          <h2 className="title mt-7 text-2xl">오늘 피부 어때요?</h2>
          <p className="mt-1 text-[15px] text-sub">두 개까지 고를 수 있어요.</p>
          <div
            role="group"
            aria-label="오늘 피부 상태"
            className="-mx-6 mt-5 border-t border-line"
          >
            {SKIN_STATES.map((state) => (
              <ChoiceRow
                key={state}
                label={SKIN_WORDS[state].label}
                hint={SKIN_WORDS[state].hint}
                on={skinStates.includes(state)}
                onToggle={() => handlePick(state)}
              />
            ))}
          </div>
          {full && (
            <p role="status" className="mt-3 text-[15px] text-sub">
              {FULL_NOTICE}
            </p>
          )}
        </>
      ) : (
        <div className="mt-4 flex items-center justify-between border-b border-line py-2">
          <p>
            <span className="mr-3 text-[15px] text-sub">오늘 피부</span>
            <span className="emph">{labelsOf(skinStates)}</span>
          </p>
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="min-h-11 shrink-0 pl-4 underline underline-offset-4"
          >
            바꾸기
          </button>
        </div>
      )}

      <h2 id="cleansing" className="title mt-10 text-2xl">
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
