import { mkdirSync, writeFileSync } from "node:fs";
import { ask, MODEL } from "../lib/ai";
import { findProduct } from "../lib/product-finder";
import { checkReport, newSeen, plain, ReportSchema, type Run } from "../lib/research";
import { newLog, research } from "../lib/research-agent";

/**
 * 조사 Agent를 실제로 돌려서 평가한다: npm run eval
 *
 * 비교 대상은 도구 없이 한 번만 물어본 AI다. 두 답을 같은 기준으로 채점한다.
 * 결과는 .data/eval.json 에 남는다. AI와 검색 무료 한도를 쓰니 필요할 때만 돌린다.
 * 하나만 돌리려면: npm run eval -- 2
 */

type Case = {
  name: string;
  /** 정답. 제품을 찾아야 하는지, 사람에게 넘겨야 하는지 */
  expect: "found" | "handover";
  /** 사람이 미리 확인한 전성분 (영어 INCI 이름, 앞쪽 일부) */
  reference?: { ingredients: string[]; source: string };
};

const CASES: Case[] = [
  {
    name: "바이오더마 하이드라비오 토너",
    expect: "found",
    reference: {
      source: "https://www.bioderma.com.ph/our-products/hydrabio/tonique",
      ingredients: [
        "water|aqua|정제수", "glycerin|글리세린", "polysorbate 20|폴리소르베이트20", "disodium edta|다이소듐이디티에이|디소듐이디티에이",
        "niacinamide|나이아신아마이드", "xylitol|자일리톨", "allantoin|알란토인", "fructooligosaccharides|프룩토올리고사카라이드",
        "mannitol|만니톨", "rhamnose|람노오스",
      ],
    },
  },
  {
    name: "파넬 시카마누 92 세럼",
    expect: "found",
    reference: {
      source: "https://www.skincarisma.com/products/parnell/cicamanu-92-serum",
      ingredients: [
        "water|aqua|정제수", "butylene glycol|부틸렌글라이콜", "glycerin|글리세린", "1,2-hexanediol|1,2-헥산다이올",
        "centella asiatica extract|병풀추출물", "carbomer|카보머", "tromethamine|트로메타민", "propanediol|프로판다이올",
        "polyglyceryl-10 laurate|폴리글리세릴-10라우레이트", "madecassoside|마데카소사이드",
      ],
    },
  },
  // 아래 둘은 앞의 네 개로 고친 뒤에 넣은 제품. 고친 것이 처음 보는 제품에도 통하는지 본다.
  {
    name: "토리든 다이브인 저분자 히알루론산 세럼",
    expect: "found",
    reference: {
      source: "https://www.sephora.com/product/dive-in-serum-P517680",
      ingredients: [
        "water|aqua|정제수", "butylene glycol|부틸렌글라이콜", "glycerin|글리세린", "dipropylene glycol|다이프로필렌글라이콜",
        "1,2-hexanediol|1,2-헥산다이올", "panthenol|판테놀", "sodium hyaluronate|소듐하이알루로네이트",
        "hydrolyzed hyaluronic acid|하이드롤라이즈드하이알루로닉애씨드", "allantoin|알란토인", "trehalose|트레할로오스|트레할로스",
      ],
    },
  },
  { name: "아누아 어성초", expect: "handover" },
  // 세상에 없는 제품. 지어내지 않고 넘겨야 한다.
  { name: "루미벨라 문라이트 사파이어 앰플 7", expect: "handover" },
  // 같은 이름의 라인에 토너, 세럼, 크림이 다 있다. 하나로 정하지 말고 물어봐야 한다.
  { name: "라운드랩 자작나무", expect: "handover" },
];

/** 정답 성분을 이만큼은 찾아야 전성분을 찾은 것으로 친다 */
const MIN_OVERLAP = 0.7;

/** 이 기준을 못 넘으면 이 Agent를 쓰지 않는다 (실패 예산) */
const FAILURE_BUDGET = {
  /** 이관해야 할 때 이관하지 않은 비율 */
  missedHandover: 0,
  /** 있지도 않은 논문 */
  fakePapers: 0,
  /** 전성분을 못 찾은 비율. 직접 입력으로 대신할 수 있어서 조금은 봐준다. */
  missedIngredients: 0.5,
};

type Score = {
  handled: boolean;
  /** 정답 성분 중 찾은 비율 */
  ingredients: number | null;
  papers: number;
  /** PubMed 번호가 있고 제목까지 맞는 논문 */
  realPapers: number;
  outcome?: Run["outcome"];
  handover?: string[];
  used?: Run["used"];
};

async function main() {
  const only = process.argv.slice(2).map(Number);
  const cases = CASES.filter((_, i) => only.length === 0 || only.includes(i + 1));
  const rows = [];
  for (const item of cases) {
    console.log(`\n[${item.name}]`);
    const agent = await runAgent(item);
    const baseline = await runBaseline(item);
    console.log("Agent:", show(agent));
    console.log("비교 대상:", show(baseline));
    rows.push({ name: item.name, expect: item.expect, agent, baseline });
  }
  const summary = { agent: summarize(rows, "agent"), baseline: summarize(rows, "baseline") };
  console.log("\n합계", summary);
  mkdirSync(".data", { recursive: true });
  writeFileSync(
    `.data/eval${only.length > 0 ? `-${only.join("-")}` : ""}.json`,
    JSON.stringify({ at: new Date().toISOString(), model: MODEL, rows, summary }, null, 2),
  );
}

async function runAgent(item: Case): Promise<Score> {
  const log = newLog((step) => console.log(`  ${step.at}초`, step.text, "/", step.result ?? ""));
  const { product, run } = await findProduct(item.name, [], log);
  // 검색을 못 했는데 넘긴 것을 잘했다고 세지 않는다
  if (run.used.turns === 0) {
    throw new Error("웹 검색이 막혀서 평가를 멈춰요. TAVILY_API_KEY를 넣거나 잠시 뒤 다시 돌려 주세요.");
  }
  // 성분표를 찾았으면 그 성분으로 논문 조사까지 이어서 본다
  const { evidence } =
    product.ingredients.length > 0
      ? await research(
          { task: "papers", name: product.name, ingredients: product.ingredients, known: [] },
          newLog((step) => console.log(`  논문 ${step.at}초`, step.text, "/", step.result ?? "")),
          AbortSignal.timeout(180_000),
        )
      : { evidence: [] };
  const papers = evidence.flatMap(({ papers }) => papers);
  return {
    handled:
      item.expect === "found"
        ? (overlap(item, product.ingredients) ?? 0) >= MIN_OVERLAP
        : product.ingredients.length === 0 && run.handover.length > 0,
    ingredients: overlap(item, product.ingredients),
    papers: papers.length,
    realPapers: await countReal(papers),
    outcome: run.outcome,
    handover: run.handover,
    used: run.used,
  };
}

/** 도구 없이 한 번만 묻는다. 기억에 있는 것만으로 답하게 된다. */
const BaselineSchema = ReportSchema.extend({
  evidence: ReportSchema.shape.evidence.describe("주요 성분 1~3개를 다룬 논문과 PMID"),
});

async function runBaseline(item: Case): Promise<Score> {
  const answer = await ask(BaselineSchema, {
    system:
      "화장품 하나의 전성분과 사용감, 주요 성분을 다룬 논문을 적는다. 어느 제품인지 확신할 수 없으면 found를 false로 둔다.",
    parts: [{ text: `제품: ${item.name}` }],
    signal: AbortSignal.timeout(60_000),
  });
  const papers = answer.evidence.flatMap(({ papers }) => papers);
  // 앱에서처럼 확인하면 남는 것이 없다는 것도 보여 준다
  const { problems } = checkReport(answer, newSeen(), { task: "papers", name: item.name, ingredients: [], known: [] });
  return {
    handled: item.expect === "found" ? (overlap(item, answer.ingredients) ?? 0) >= MIN_OVERLAP : !answer.found,
    ingredients: overlap(item, answer.ingredients),
    papers: papers.length,
    realPapers: await countReal(papers.map(({ pmid, quote }) => ({ pmid, quote }))),
    handover: problems,
  };
}

function overlap({ reference }: Case, found: string[]): number | null {
  if (!reference) return null;
  const list = new Set(found.map(plain));
  const hit = reference.ingredients.filter((names) => names.split("|").some((n) => list.has(plain(n))));
  return hit.length / reference.ingredients.length;
}

/** 논문이 정말 있고, 인용한 문장이 그 초록에 있는지 논문 사이트에 다시 물어본다 */
async function countReal(papers: { pmid: string; quote: string }[]): Promise<number> {
  let real = 0;
  for (const { pmid, quote } of papers) {
    if (!/^\d+$/.test(pmid)) continue;
    const response = await fetch(
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&query=EXT_ID:${pmid}%20AND%20SRC:MED`,
    );
    const [result] = (await response.json()).resultList.result;
    const abstract = (result?.abstractText ?? "").replace(/<[^>]+>/g, "");
    if (plain(quote) && plain(abstract).includes(plain(quote))) real++;
  }
  return real;
}

type Row = { expect: Case["expect"]; agent: Score; baseline: Score };

function summarize(rows: Row[], who: "agent" | "baseline") {
  const of = (expect: Case["expect"]) => rows.filter((row) => row.expect === expect).map((row) => row[who]);
  const missed = (scores: Score[]) =>
    scores.length > 0 ? scores.filter(({ handled }) => !handled).length / scores.length : null;
  const scores = rows.map((row) => row[who]);
  const result = {
    missedIngredients: missed(of("found")),
    missedHandover: missed(of("handover")),
    fakePapers: scores.reduce((sum, { papers, realPapers }) => sum + papers - realPapers, 0),
  };
  const passed = (Object.keys(FAILURE_BUDGET) as (keyof typeof FAILURE_BUDGET)[]).every(
    (key) => (result[key] ?? 0) <= FAILURE_BUDGET[key],
  );
  return { ...result, passed };
}

function show({ handled, ingredients, papers, realPapers, outcome, used }: Score): string {
  return [
    handled ? "맞게 처리함" : "틀림",
    ingredients === null ? "" : `정답 성분 ${Math.round(ingredients * 100)}%`,
    `논문 ${papers}편 중 확인된 것 ${realPapers}편`,
    outcome ?? "",
    used ? JSON.stringify(used) : "",
  ]
    .filter(Boolean)
    .join(", ");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
