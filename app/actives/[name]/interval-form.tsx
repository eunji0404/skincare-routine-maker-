"use client";

import { useState, useTransition } from "react";
import { secondaryButton } from "@/components/button-style";
import { MAX_INTERVAL_DAYS, type ActiveSetting } from "@/lib/actives";
import { saveInterval } from "../actions";

/** 며칠마다 쓸지 사용자가 직접 정한다. 앱은 숫자를 권하지 않는다. */
export function IntervalForm({
  active,
  setting,
  medicine,
}: {
  active: string;
  setting: ActiveSetting | null;
  medicine: boolean;
}) {
  const [days, setDays] = useState(String(setting?.min_interval_days ?? ""));
  const [note, setNote] = useState(setting?.note ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const changed =
    days !== String(setting?.min_interval_days ?? "") ||
    note !== (setting?.note ?? "");

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      setError((await saveInterval({ active, days, note })).error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8">
      <h2 className="emph text-lg">며칠마다 쓸까요?</h2>
      <p className={`mt-1 text-[15px] leading-relaxed ${medicine ? "text-rest" : "text-sub"}`}>
        {medicine
          ? "약이 들어 있어요. 설명서나 처방받은 대로 적어 주세요. 모르면 처방받은 곳이나 약국에 물어보세요."
          : "제품 설명서에 적힌 대로, 또는 내 피부에 맞던 간격을 적어 주세요."}
      </p>
      <label className="mt-4 flex items-baseline gap-2 text-lg">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_INTERVAL_DAYS}
          value={days}
          onChange={(e) => setDays(e.target.value)}
          aria-label="사용 간격(일)"
          className="w-20 border-b border-line bg-transparent py-2 text-center text-2xl focus:border-rose focus:outline-none"
        />
        일마다 한 번
      </label>
      <p className="mt-1 text-sm text-sub">
        매일이면 1, 하루 걸러 쓰면 2예요. 비우면 설정이 지워져요.
      </p>
      <label className="mt-5 block">
        <span className="emph">메모</span>{" "}
        <span className="text-sm text-sub">선택</span>
        <input
          value={note}
          maxLength={100}
          autoComplete="off"
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full border-b border-line bg-transparent py-2 focus:border-rose focus:outline-none"
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-center text-rest">
          {error}
        </p>
      )}
      {changed && (
        <button type="submit" disabled={pending} className={`mt-5 ${secondaryButton}`}>
          {pending ? "저장하는 중" : "간격 저장하기"}
        </button>
      )}
    </form>
  );
}
