import type { Step } from "@/lib/research";

/** 조사 Agent가 한 일을 차례대로 보여 준다 */
export function RunSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="border-l border-line pl-4">
      {steps.map((step, i) => (
        <li key={i} className="py-2">
          <p className="text-[15px] leading-snug">
            {step.url ? (
              <a
                href={step.url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {step.text}
              </a>
            ) : (
              step.text
            )}
            <span className="ml-2 text-[13px] text-sub">{step.at}초</span>
          </p>
          {step.why && <p className="mt-0.5 text-[13px] leading-snug text-sub">{step.why}</p>}
          {step.result && <p className="mt-0.5 text-[13px] leading-snug">{step.result}</p>}
        </li>
      ))}
    </ol>
  );
}
