"use client";

import { useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import { TIMES, type Time } from "@/lib/actives";
import { recordUse } from "../actions";

/** 이 액티브가 든 제품을 썼다고 기록한다 */
export function RecordForm({
  products,
  today,
  defaultTime,
}: {
  /** 최근에 쓴 제품부터 */
  products: { id: string; name: string }[];
  today: string;
  defaultTime: Time;
}) {
  const [productId, setProductId] = useState(products[0].id);
  const [time, setTime] = useState<Time>(defaultTime);
  const [date, setDate] = useState(today);
  const [message, setMessage] = useState<{ text: string; bad: boolean }>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(undefined);
    startTransition(async () => {
      const { error } = await recordUse({ productId, date, time });
      setMessage({ text: error ?? "기록했어요.", bad: Boolean(error) });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8">
      <h2 className="emph text-lg">쓴 날 기록하기</h2>
      {products.length > 1 && (
        <div role="group" aria-label="쓴 제품" className="mt-3 flex flex-wrap gap-2">
          {products.map(({ id, name }) => (
            <Chip key={id} on={id === productId} onClick={() => setProductId(id)}>
              {name}
            </Chip>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="쓴 때" className="flex gap-2">
          {TIMES.map(({ key, label }) => (
            <Chip key={key} on={key === time} onClick={() => setTime(key)}>
              {label}
            </Chip>
          ))}
        </div>
        <input
          type="date"
          aria-label="쓴 날짜"
          required
          max={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-11 min-w-0 flex-1 border-b border-line bg-transparent focus:border-cocoa focus:outline-none"
        />
      </div>
      <button type="submit" disabled={pending} className={`mt-5 ${primaryButton}`}>
        {pending ? "기록하는 중" : date === today ? "오늘 썼어요" : "이날 썼어요"}
      </button>
      <p
        aria-live="polite"
        className={`mt-2 min-h-6 text-center text-[15px] ${message?.bad ? "text-rest" : "text-sub"}`}
      >
        {message?.text}
      </p>
    </form>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-full px-4 ${on ? "bg-cocoa text-white" : "bg-blush"}`}
    >
      {children}
    </button>
  );
}
