"use client";

import { useState } from "react";
import { RoutineEditor, type ProductChoice } from "@/components/routine-editor";
import { TIMES, type Time } from "@/lib/actives";

/** 하루 중 한때에 바른 제품. 그 자리에서 고칠 수 있다. */
export function SlotLog({
  date,
  time,
  used,
  products,
}: {
  date: string;
  time: Time;
  /** 바르는 순서대로. 화장대에서 뺀 제품은 id가 null */
  used: { id: string | null; name: string }[];
  products: ProductChoice[];
}) {
  const [editing, setEditing] = useState(false);
  const label = TIMES.find(({ key }) => key === time)?.label;

  return (
    <section className="mt-7">
      <div className="flex items-center justify-between">
        <h3 className="emph text-lg">{label}에 바른 제품</h3>
        {products.length > 0 && (
          <button
            type="button"
            aria-label={editing ? `${label} 기록 그만 고치기` : `${label} 기록 고치기`}
            onClick={() => setEditing(!editing)}
            className="-mr-2 h-11 px-2 text-[15px] text-sub"
          >
            {editing ? "그만두기" : used.length > 0 ? "고치기" : "기록하기"}
          </button>
        )}
      </div>
      {editing ? (
        <div className="mt-2">
          <RoutineEditor
            date={date}
            time={time}
            products={products}
            initial={used.flatMap(({ id }) => id ?? [])}
            onDone={() => setEditing(false)}
          />
        </div>
      ) : used.length > 0 ? (
        <p className="leading-relaxed">{used.map(({ name }) => name).join(", ")}</p>
      ) : (
        <p className="text-sub">기록이 없어요.</p>
      )}
    </section>
  );
}
