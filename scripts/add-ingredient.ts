import { writeFileSync } from "node:fs";
import { INGREDIENTS } from "../lib/ingredients";
import { evidenceFor } from "../lib/research";
import { newLog, research } from "../lib/research-agent";

/**
 * 성분 데이터베이스에 성분을 하나 더한다: npm run add-ingredient -- 트레할로스
 *
 * 조사 Agent가 논문을 찾고, 코드가 초록과 대조한 것만 lib/ingredients.json 끝에
 * 넣는다. AI가 쓴 설명과 요약이 맞는지 원문을 열어 읽어 본 뒤에 커밋한다.
 */
async function main() {
  const name = process.argv.slice(2).join(" ").trim();
  if (!name) throw new Error("성분 이름을 적어 주세요. 예: npm run add-ingredient -- 트레할로스");
  // 하는 일만 적어 둔 성분에는 논문을 찾아 채울 수 있다
  const [existing] = evidenceFor([name], INGREDIENTS);
  if (existing && existing.papers.length > 0) throw new Error("이미 논문까지 있는 성분이에요.");

  const { evidence } = await research(
    { task: "papers", name, ingredients: [name], known: [] },
    newLog((step) => console.log(`${step.at}초`, step.text, step.result ?? "")),
    AbortSignal.timeout(180_000),
  );
  const found = evidence
    .filter(({ papers }) => papers.length > 0)
    .map((item) => (existing ? { ...existing, papers: item.papers } : item))
    .slice(0, existing ? 1 : undefined);
  if (found.length === 0) throw new Error("맞는 논문을 찾지 못해서 넣지 않았어요.");

  writeFileSync("lib/ingredients.json", `${JSON.stringify([...INGREDIENTS.filter((item) => item !== existing), ...found], null, 2)}\n`);
  console.log(JSON.stringify(found, null, 2));
  console.log("\nlib/ingredients.json 끝에 넣었어요. 논문을 열어 요약이 맞는지 읽어 보세요.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
