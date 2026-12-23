"use client";

import { useOptimistic, useState, useTransition } from "react";
import { recordMorning } from "@/app/logs/actions";
import { MORNINGS, SYMPTOMS, type DailyLog } from "@/lib/daily-log";

type Feedback = Pick<DailyLog, "morning" | "symptoms">;

/** 아침 피부와 난 것을 눌러서 남긴다. 고른 것을 다시 누르면 지워진다. */
export function MorningPicker({
  date,
  log,
  label,
}: {
  date: string;
  /** 이미 남긴 기록 */
  log?: Feedback;
  /** 화면을 읽어 주는 기능에 알려 줄 이름 */
  label: string;
}) {
  const [shown, setShown] = useOptimistic<Feedback>(log ?? { morning: null, symptoms: [] });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function record(next: Feedback) {
    startTransition(async () => {
      setShown(next);
      const result = await recordMorning({ date, ...next }).catch(() => ({
        error: "연결이 끊겼어요. 다시 눌러 주세요.",
      }));
      setError(result.error);
    });
  }

  return (
    <>
      <div role="group" aria-label={label} className="mt-3 grid grid-cols-3 gap-2">
        {MORNINGS.map(({ key, label }) => (
          <Choice
            key={key}
            on={key === shown.morning}
            disabled={pending}
            onClick={() => record({ ...shown, morning: key === shown.morning ? null : key })}
          >
            {label}
          </Choice>
        ))}
      </div>
      <p className="mt-5">뭐가 났나요?</p>
      <div role="group" aria-label={`${label}에 난 것`} className="mt-2 grid grid-cols-4 gap-2">
        {SYMPTOMS.map(({ name }) => {
          const on = shown.symptoms.includes(name);
          return (
            <Choice
              key={name}
              on={on}
              disabled={pending}
              onClick={() =>
                record({
                  ...shown,
                  symptoms: on
                    ? shown.symptoms.filter((other) => other !== name)
                    : [...shown.symptoms, name],
                })
              }
            >
              {name}
            </Choice>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[15px] text-rest">
          {error}
        </p>
      )}
      {shown.symptoms.length > 0 && (
        <p role="status" className="mt-3 text-[15px] leading-relaxed">
          심하거나 오래가면 피부과 상담을 받아 보세요. 약을 바르고 있다면 처방받은
          곳이나 약국에 물어보세요.
        </p>
      )}
    </>
  );
}

function Choice({
  on,
  ...button
}: { on: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`h-12 rounded-full ${on ? "bg-rose text-white" : "bg-blush"}`}
      {...button}
    />
  );
}
