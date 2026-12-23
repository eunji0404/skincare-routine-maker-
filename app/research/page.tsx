import type { Metadata } from "next";
import { connection } from "next/server";
import { RunSteps } from "@/components/run-steps";
import { Wall } from "@/components/wall";
import { formatIsoDate, todayIso } from "@/lib/date";
import type { Outcome, Run } from "@/lib/research";
import { researchStore } from "@/lib/research-db";

export const metadata: Metadata = { title: "조사 기록" };

const OUTCOMES: Record<Outcome, string> = {
  done: "점검까지 통과",
  budget: "예산을 다 써서 멈춤",
  stalled: "새 자료가 없어서 멈춤",
  rejected: "확인된 것만 남기고 멈춤",
  failed: "오류로 멈춤",
};

export default async function ResearchPage() {
  await connection();
  const runs = await (await researchStore()).runs();

  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">조사 기록</h1>
        <p className="mt-1 pb-6 text-[15px] leading-relaxed text-sub">
          조사 Agent가 무엇을 찾아봤고 왜 멈췄는지 남겨 둔 기록이에요.
        </p>
      </Wall>
      <div className="px-6 pt-2">
        {runs.length === 0 ? (
          <p className="py-8 leading-relaxed text-sub">
            아직 조사한 적이 없어요. 제품 추가에서 AI로 찾으면 여기에 쌓여요.
          </p>
        ) : (
          runs.map((run) => <RunItem key={run.id} run={run} />)
        )}
      </div>
    </>
  );
}

function RunItem({ run }: { run: Run }) {
  const { turns, searches, reads, papers, tokens, seconds } = run.used;
  return (
    <details className="border-b border-line">
      <summary className="cursor-pointer py-4">
        <span className="emph">{run.product}</span>
        <span className="mt-0.5 block text-[13px] text-sub">
          {formatIsoDate(todayIso(new Date(run.started_at)))}, {OUTCOMES[run.outcome]}
        </span>
      </summary>
      <p className="text-[13px] leading-relaxed text-sub">
        AI 호출 {turns}번, 웹 검색 {searches}번, 페이지 {reads}개, 논문 검색 {papers}번, 토큰{" "}
        {tokens.toLocaleString("ko-KR")}개, {seconds}초 ({run.model})
      </p>
      {run.handover.length > 0 && (
        <>
          <h2 className="emph mt-4 text-[15px]">직접 확인할 것</h2>
          <ul className="mt-1 space-y-1 text-[15px] leading-relaxed">
            {run.handover.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-4 mb-6">
        <RunSteps steps={run.steps} />
      </div>
    </details>
  );
}
