"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { recordRoutine } from "@/app/logs/actions";
import { primaryButton } from "@/components/button-style";
import { RoutineEditor, type ProductChoice } from "@/components/routine-editor";
import type { RoutineView } from "./actions";

/** 추천받은 루틴 아래의 "이대로 발랐어요". 다르게 발랐으면 제품만 바꾼다. */
export function RecordRoutine({
  routine,
  states,
  products,
}: {
  routine: RoutineView;
  states: string[];
  products: ProductChoice[];
}) {
  // 액티브 화면에서 하나만 먼저 기록했을 수 있으니, 이미 있는 기록은 남겨 둔다
  const [recorded, setRecorded] = useState(routine.recordedIds);
  const [done, setDone] = useState(routine.recorded);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const { date, time, usedIds } = routine;

  function handleRecord() {
    startTransition(async () => {
      const result = await recordRoutine({
        date,
        time,
        productIds: usedIds,
        replace: false,
        states,
      }).catch(() => ({ error: "연결이 끊겼어요. 다시 눌러 주세요." }));
      setError(result.error);
      if (!result.error) {
        setRecorded([...new Set([...recorded, ...usedIds])]);
        setDone(true);
      }
    });
  }

  if (editing) {
    return (
      <>
        <h3 className="emph mb-3 text-lg">실제로 바른 제품을 골라 주세요</h3>
        <RoutineEditor
          date={date}
          time={time}
          products={products}
          initial={done ? recorded : [...new Set([...recorded, ...usedIds])]}
          states={states}
          onDone={(ids) => {
            setRecorded(ids);
            setDone(ids.length > 0);
            setEditing(false);
          }}
        />
        <TextButton onClick={() => setEditing(false)}>그만두기</TextButton>
      </>
    );
  }

  if (done) {
    const names = products.filter(({ id }) => recorded.includes(id)).map(({ name }) => name);
    return (
      <div role="status">
        <h3 className="emph text-lg">기록했어요</h3>
        <p className="mt-1 leading-relaxed">{names.join(", ")}</p>
        {time === "pm" && (
          <p className="mt-1 text-[15px] leading-relaxed text-sub">
            내일 아침 홈에서 피부가 어땠는지도 남겨 주세요.
          </p>
        )}
        <div className="flex gap-6">
          <TextButton onClick={() => setEditing(true)}>고치기</TextButton>
          <Link
            href={`/logs?day=${date}`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            기록 보기
          </Link>
        </div>
      </div>
    );
  }

  const cleansers = products.filter(
    ({ id, category }) => category === "클렌징" && usedIds.includes(id),
  );
  return (
    <>
      <button
        type="button"
        disabled={pending || usedIds.length === 0}
        onClick={handleRecord}
        className={primaryButton}
      >
        {pending ? "기록하는 중" : "이대로 발랐어요"}
      </button>
      {cleansers.length > 0 && (
        <p className="mt-2 text-center text-[15px] text-sub">
          클렌징({cleansers.map(({ name }) => name).join(", ")})도 함께 기록돼요.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-center text-rest">
          {error}
        </p>
      )}
      <div className="text-center">
        <TextButton onClick={() => setEditing(true)}>다르게 발랐어요</TextButton>
      </div>
    </>
  );
}

function TextButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 underline underline-offset-4"
    >
      {children}
    </button>
  );
}
