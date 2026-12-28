"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import { ChoiceRow } from "@/components/choice-row";
import { Wall } from "@/components/wall";
import { BASE_WORDS, SKIN_BASES, skinTypeLabel, type SkinType } from "@/lib/skin-type";
import { answerLater, saveSkinType } from "./actions";

type Choice = { label: string; hint: string; answer: Partial<SkinType> };

const QUESTIONS: { title: string; help: string; choices: Choice[] }[] = [
  {
    title: "세안하고 나면 얼굴이 어때요?",
    help: "아무것도 바르지 않고 30분쯤 지났을 때를 떠올려 주세요.",
    choices: SKIN_BASES.map((base) => ({
      label: BASE_WORDS[base].answer,
      hint: BASE_WORDS[base].hint,
      answer: { base },
    })),
  },
  {
    title: "새 제품을 바르면 따갑거나 붉어지나요?",
    help: "평소에 자주 그런지 골라 주세요.",
    choices: [
      { label: "자주 그래요", hint: "", answer: { sensitive: true } },
      { label: "거의 안 그래요", hint: "", answer: { sensitive: false } },
    ],
  },
  {
    title: "뾰루지가 잘 나는 편이에요?",
    help: "한 달에 여러 번 나면 잘 나는 편으로 골라 주세요.",
    choices: [
      { label: "잘 나요", hint: "", answer: { breakout: true } },
      { label: "가끔이거나 안 나요", hint: "", answer: { breakout: false } },
    ],
  },
];

/** 한 화면에 하나씩 묻는다. 답을 누르면 다음 질문으로 넘어간다. */
export function SkinSurvey({ saved, first }: { saved: SkinType | null; first: boolean }) {
  const [answers, setAnswers] = useState<Partial<SkinType>>(saved ?? {});
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // 질문이 바뀌면 화면을 읽어 주는 기능이 새 질문부터 읽게 한다
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  function go(next: number) {
    moved.current = true;
    setError(undefined);
    setStep(next);
  }

  function handleSave(skin: SkinType) {
    startTransition(async () => {
      const result = await saveSkinType(skin, first).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      // 저장되면 다른 화면으로 넘어가서 돌아오는 값이 없다
      setError(result?.error);
    });
  }

  const question = QUESTIONS[step];
  const { base, sensitive, breakout } = answers;
  const skin =
    base && sensitive !== undefined && breakout !== undefined
      ? { base, sensitive, breakout }
      : null;

  return (
    <>
      <Wall>
        <p className="text-[15px] text-sub">
          {question ? `내 피부타입 ${step + 1}/${QUESTIONS.length}` : "내 피부타입"}
        </p>
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="emph mt-2 text-[27px] leading-snug tracking-tight outline-none"
        >
          {question ? question.title : skin && skinTypeLabel(skin)}
        </h1>
        <p className="mt-2 pb-7 leading-relaxed text-sub">
          {question ? question.help : skin && BASE_WORDS[skin.base].care}
        </p>
      </Wall>

      {question ? (
        <div role="group" aria-label={question.title} className="border-t border-line">
          {question.choices.map(({ label, hint, answer }) => (
            <ChoiceRow
              key={label}
              label={label}
              hint={hint}
              stacked
              on={Object.entries(answer).every(
                ([key, value]) => answers[key as keyof SkinType] === value,
              )}
              onToggle={() => {
                setAnswers({ ...answers, ...answer });
                go(step + 1);
              }}
            />
          ))}
        </div>
      ) : (
        skin && (
          <div className="px-6 pt-7">
            <p className="leading-relaxed">
              오늘의 조합에서 그날 피부 상태를 고르면 그 상태를 먼저 따라요. 피부타입은
              내 계정에서 언제든 고칠 수 있어요.
            </p>
            {error && (
              <p role="alert" className="mt-4 text-rest">
                {error}
              </p>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => handleSave(skin)}
              className={`mt-7 ${primaryButton}`}
            >
              {pending ? "저장하는 중" : "저장하기"}
            </button>
          </div>
        )
      )}

      <div className="flex justify-between px-6 pt-4">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className="min-h-11 underline underline-offset-4"
          >
            이전 질문
          </button>
        ) : (
          <span />
        )}
        {first ? (
          <form action={answerLater}>
            <button type="submit" className="min-h-11 text-sub underline underline-offset-4">
              나중에 할게요
            </button>
          </form>
        ) : (
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center text-sub underline underline-offset-4"
          >
            그만두기
          </Link>
        )}
      </div>
    </>
  );
}
