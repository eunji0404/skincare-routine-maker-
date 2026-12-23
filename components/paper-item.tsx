import { STUDIES, type PaperNote } from "@/lib/research";

/** 논문 한 편. 요약, 어떤 연구인지, 원문 링크를 함께 보여 준다. */
export function PaperItem({ paper }: { paper: PaperNote }) {
  const study = STUDIES.find(({ key }) => key === paper.study)?.label;
  return (
    <>
      <p className="mt-1 leading-relaxed">{paper.summary}</p>
      <p className="mt-1 text-[13px] text-sub">
        {study}
        {/* 정리한 글의 숫자는 참가자 수가 아닐 수 있다 */}
        {paper.study === "human" &&
          (paper.participants ? `, ${paper.participants}명 참여` : ", 인원은 원문에서 확인해 주세요")}
      </p>
      <a
        href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`}
        target="_blank"
        rel="noreferrer"
        lang="en"
        className="mt-1 block py-1.5 text-[13px] leading-snug underline underline-offset-4"
      >
        {paper.title} ({/* 학술지 이름 뒤에 붙는 학회 이름은 뺀다 */}
        {paper.journal.split(" : ")[0]}, {paper.year})
      </a>
    </>
  );
}
