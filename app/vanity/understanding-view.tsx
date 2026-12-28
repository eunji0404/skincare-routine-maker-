import type { Understanding } from "@/lib/understand";

/** 광고 대신 성분으로 본 한 줄 평. 근거는 눌러야 펼쳐진다. */
export function UnderstandingView({
  understanding: { role, verdicts, tip },
  sameRoleCount,
}: {
  understanding: Understanding;
  /** 화장대에 있는, 정체가 같은 다른 제품 수 */
  sameRoleCount: number;
}) {
  return (
    <div>
      <p className="text-[15px] text-sub">성분으로 보면</p>
      <p className="title mt-1 text-2xl leading-snug">
        {role ? `${role}이에요` : "정체를 판단하기엔 정보가 부족해요"}
      </p>

      {verdicts.map((verdict) => (
        <details key={verdict.label} className="mt-3">
          <summary
            className={`cursor-pointer py-1 text-lg leading-snug ${
              verdict.level === "hard" || verdict.level === "low"
                ? "text-rest"
                : ""
            }`}
          >
            {verdict.line}
          </summary>
          <p className="mt-1 text-[15px] leading-relaxed text-sub">
            {verdict.reason}
          </p>
          <p className="flex gap-4 text-[15px]">
            {verdict.source && (
              <EvidenceLink href={verdict.source}>판단 근거</EvidenceLink>
            )}
            {verdict.amountUrl && (
              <EvidenceLink href={verdict.amountUrl}>함량 출처</EvidenceLink>
            )}
          </p>
        </details>
      ))}

      {(tip || sameRoleCount > 0) && (
        <p className="mt-4 leading-relaxed">
          {tip}{" "}
          {role &&
            sameRoleCount > 0 &&
            `화장대에 ${role}이 ${sameRoleCount}개 더 있으니 하루에 하나만 골라도 돼요.`}
        </p>
      )}
    </div>
  );
}

function EvidenceLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center text-cocoa underline underline-offset-4"
    >
      {children}
    </a>
  );
}
