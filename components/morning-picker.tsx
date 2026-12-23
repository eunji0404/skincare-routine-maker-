"use client";

import { useOptimistic, useState, useTransition } from "react";
import { recordMorning } from "@/app/logs/actions";
import { MORNINGS, type Morning } from "@/lib/daily-log";

/** 아침 피부를 한 번 눌러 남긴다. 고른 것을 다시 누르면 지워진다. */
export function MorningPicker({
  date,
  morning,
  label,
}: {
  date: string;
  morning: Morning | null;
  /** 화면을 읽어 주는 기능에 알려 줄 이름 */
  label: string;
}) {
  const [shown, setShown] = useOptimistic(morning);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handlePick(key: Morning) {
    const next = key === shown ? null : key;
    startTransition(async () => {
      setShown(next);
      const result = await recordMorning({ date, morning: next }).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      setError(result.error);
    });
  }

  return (
    <>
      <div role="group" aria-label={label} className="mt-3 grid grid-cols-3 gap-2">
        {MORNINGS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === shown}
            disabled={pending}
            onClick={() => handlePick(key)}
            className={`h-12 rounded-full ${key === shown ? "bg-rose text-white" : "bg-blush"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[15px] text-rest">
          {error}
        </p>
      )}
    </>
  );
}
