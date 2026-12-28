"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import { ChoiceRow } from "@/components/choice-row";
import { Wall } from "@/components/wall";
import {
  BASE_WORDS,
  SENSITIVITIES,
  SENSITIVITY_HINTS,
  SKIN_BASES,
  type SkinType,
} from "@/lib/skin-type";
import { answerLater, saveSkinType } from "./actions";

/** 피부타입과 민감도를 하나씩 직접 고른다 */
export function SkinForm({ saved, first }: { saved: SkinType | null; first: boolean }) {
  const [base, setBase] = useState(saved?.base);
  const [sensitivity, setSensitivity] = useState(saved?.sensitivity);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSave() {
    if (!base || !sensitivity) {
      setError("피부타입과 민감도를 하나씩 골라 주세요.");
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const result = await saveSkinType({ base, sensitivity }, first).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      // 저장되면 다른 화면으로 넘어가서 돌아오는 값이 없다
      setError(result?.error);
    });
  }

  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">내 피부타입</h1>
        <p className="mt-1 pb-6 text-[15px] text-sub">
          오늘의 조합을 고를 때 써요. 언제든 고칠 수 있어요.
        </p>
      </Wall>
      <div className="px-6">
        <h2 id="base" className="emph mt-7 text-2xl tracking-tight">
          피부타입이 뭐예요?
        </h2>
        <div role="group" aria-labelledby="base" className="-mx-6 mt-4 border-t border-line">
          {SKIN_BASES.map((name) => (
            <ChoiceRow
              key={name}
              label={name}
              hint={BASE_WORDS[name].hint}
              on={base === name}
              onToggle={() => {
                setBase(name);
                setError(undefined);
              }}
            />
          ))}
        </div>

        <h2 id="sensitivity" className="emph mt-9 text-2xl tracking-tight">
          얼마나 민감해요?
        </h2>
        <div
          role="group"
          aria-labelledby="sensitivity"
          className="-mx-6 mt-4 border-t border-line"
        >
          {SENSITIVITIES.map((level) => (
            <ChoiceRow
              key={level}
              label={level}
              hint={SENSITIVITY_HINTS[level]}
              on={sensitivity === level}
              onToggle={() => {
                setSensitivity(level);
                setError(undefined);
              }}
            />
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-6 text-center text-rest">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={handleSave}
          className={`mt-8 ${primaryButton}`}
        >
          {pending ? "저장하는 중" : "저장하기"}
        </button>
        <div className="mt-2 text-center text-sub">
          {first ? (
            <form action={answerLater}>
              <button type="submit" className="min-h-11 underline underline-offset-4">
                나중에 할게요
              </button>
            </form>
          ) : (
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              그만두기
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
