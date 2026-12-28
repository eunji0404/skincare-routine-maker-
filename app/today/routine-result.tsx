"use client";

import Link from "next/link";
import { useState } from "react";
import { Bottle } from "@/components/bottle";
import { PaperItem } from "@/components/paper-item";
import type { ProductChoice } from "@/components/routine-editor";
import { Shelf } from "@/components/wall";
import type { Recommendation, RoutineView } from "./actions";
import { RecordRoutine } from "./record-routine";

/** 추천받은 루틴. 지금 바를 것이 먼저 나온다. */
export function RoutineResult({
  result,
  products,
}: {
  result: Recommendation;
  products: ProductChoice[];
}) {
  const [index, setIndex] = useState(0);
  const routine = result.routines[index];

  return (
    <section className="-mx-6 mt-10 bg-wall pt-7">
      <div role="group" aria-label="루틴 고르기" className="flex gap-2 px-6">
        {result.routines.map((view, i) => (
          <button
            key={view.time}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={`h-11 rounded-full px-5 ${i === index ? "bg-rose text-white" : "bg-blush"}`}
          >
            {titleOf(view)}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        <h2 className="sr-only">{titleOf(routine)} 루틴</h2>
        <div className="px-6 pt-6">
          <p className="text-[15px] text-sub">이번 액티브</p>
          <h3 className="emph mt-0.5 text-[26px] leading-snug tracking-tight">
            {routine.focus.name}
          </h3>
          <p className="mt-1 leading-relaxed">{routine.focus.line}</p>
        </div>
        <p className="px-6 pt-4 text-lg leading-relaxed">{routine.reason}</p>
        <p className="px-6 pt-1 text-[13px] text-sub">
          {routine.byAi
            ? "앱 규칙으로 추린 제품 중에서 AI가 골랐어요."
            : "앱 규칙으로 골랐어요."}
        </p>
        <Steps routine={routine} />

        <div className="space-y-7 bg-paper px-6 pt-8 pb-2">
          <div>
            {index === 0 ? (
              <RecordRoutine routine={routine} states={result.states} products={products} />
            ) : (
              <p className="text-[15px] leading-relaxed text-sub">
                {titleOf(routine)}에 다시 추천받으면 여기서 바로 기록할 수 있어요.
              </p>
            )}
          </div>
          <Papers routine={routine} />
          {routine.resting.length > 0 && (
            <div>
              <h3 className="emph text-lg">이번에 쉬는 액티브</h3>
              <ul className="mt-2">
                {routine.resting.map(({ active, reason }) => (
                  <li key={active} className="border-b border-line">
                    <Link
                      href={`/actives/${encodeURIComponent(active)}`}
                      className="block py-3"
                    >
                      <span className="emph">{active}</span>
                      <span className="mt-0.5 block text-[15px] leading-relaxed text-sub">
                        {reason}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.medicines.length > 0 && (
            <div>
              <h3 className="emph text-lg">약은 따로 챙겨 주세요</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-sub">
                약을 언제, 어떤 순서로 바를지는 앱이 정하지 않아요. 설명서나
                처방받은 대로 써 주세요.
                {result.medicines.some(({ hasInterval }) => !hasInterval) &&
                  " 설명서나 처방에 적힌 간격을 넣어 두면 나머지 루틴을 그날에 맞춰 짜 드려요."}
              </p>
              <ul className="mt-1">
                {result.medicines.map(({ id, name, actives }) => (
                  <li key={id}>
                    <Link
                      href={
                        actives[0]
                          ? `/actives/${encodeURIComponent(actives[0])}`
                          : `/vanity/${id}`
                      }
                      className="inline-flex min-h-11 items-center text-rose underline underline-offset-4"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(routine.notes.length > 0 || result.expired.length > 0) && (
            <div>
              <h3 className="emph text-lg">알아 두세요</h3>
              <ul className="mt-1 space-y-1 text-[15px] leading-relaxed text-sub">
                {routine.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
                {result.expired.length > 0 && (
                  <li>유통기한이 지나서 뺀 제품: {result.expired.join(", ")}</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function titleOf({ time, isToday }: RoutineView): string {
  return `${isToday ? "오늘" : "내일"} ${time === "am" ? "아침" : "저녁"}`;
}

/** 이유에 붙이는 논문. 조합을 정하는 데는 쓰지 않는다. */
function Papers({ routine: { papers, steps } }: { routine: RoutineView }) {
  if (steps.length === 0) return null;
  return (
    <div>
      <h3 className="emph text-lg">성분을 다룬 논문</h3>
      {papers.length > 0 ? (
        <>
          <p className="mt-1 text-[15px] leading-relaxed text-sub">
            이 제품이나 루틴이 아니라 성분을 시험한 연구예요. 제품에 든 양은 연구와
            다를 수 있어요.
          </p>
          <ul>
            {papers.map(({ product, ingredient, paper }) => (
              <li key={paper.pmid} className="border-b border-line py-4 last:border-0">
                <p className="text-[15px] text-sub">
                  <span className="emph text-ink">{ingredient}</span> {product}
                </p>
                <PaperItem paper={paper} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1 text-[15px] leading-relaxed text-sub">
          오늘 피부 상태와 이어지는 논문은 찾은 것이 없어요.
        </p>
      )}
    </div>
  );
}

/** 바르는 순서대로 선반에 하나씩 놓는다 */
function Steps({ routine }: { routine: RoutineView }) {
  if (routine.steps.length === 0) {
    return (
      <p className="px-6 py-10 text-sub">
        이번에 바를 수 있는 제품이 화장대에 없어요.
      </p>
    );
  }
  return (
    <div className="relative mt-6 pb-7">
      <div className="absolute inset-x-0 top-29">
        <Shelf />
      </div>
      {/* 제품이 많으면 옆으로 넘겨 본다 */}
      <ol className="relative flex overflow-x-auto px-3">
        {routine.steps.map((step, i) => (
          <li key={step.id} className="w-24 shrink-0 grow px-1 text-center">
            <Link href={`/vanity/${step.id}`} className="block">
              <span className="flex h-32 items-end justify-center">
                <Bottle
                  look={step.look}
                  className={step.look.shape === "jar" ? "h-13 w-auto" : "h-30 w-auto"}
                />
              </span>
              <span className="mt-7 block text-[13px] text-sub">
                {i + 1}. {step.category}
              </span>
              <span className="emph mt-0.5 block text-[15px] leading-snug">
                {step.name}
              </span>
              <span className="mt-1.5 flex flex-wrap justify-center gap-1 empty:hidden">
                {step.actives.map((active) => (
                  <span key={active} className="rounded-full bg-rose px-2 py-0.5 text-xs text-white">
                    {active}
                  </span>
                ))}
                {step.daily.map((active) => (
                  <span key={active} className="rounded-full bg-blush px-2 py-0.5 text-xs">
                    {active}
                  </span>
                ))}
                {step.texture && (
                  <span className="rounded-full border border-line bg-paper/60 px-2 py-0.5 text-xs text-sub">
                    {step.texture}
                    {step.estimated && " (추정)"}
                  </span>
                )}
              </span>
              {step.how && (
                <span className="mt-1.5 block text-[13px] leading-snug">{step.how}</span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
