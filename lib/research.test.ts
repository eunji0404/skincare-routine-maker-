import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoryOf,
  checkReport,
  handoverOf,
  LIMITS,
  newSeen,
  overBudget,
  papersFor,
  type Evidence,
  type Paper,
  type Report,
  type Seen,
} from "./research.ts";

const PAGE = "https://shop.example/toner";
const paper: Paper = {
  pmid: "111",
  title: "Panthenol cream",
  journal: "J Test",
  year: "2020",
  abstract:
    "We tested a 5% panthenol cream on 1,044 healthy adults. The cream significantly decreased water loss after 30 days.",
  review: false,
};

function seenAll(): Seen {
  const seen = newSeen();
  seen.urls.add(PAGE);
  seen.pages.set(PAGE, "전성분: 정제수, 글리세린, 판테놀, 1,2-헥산다이올. 판테놀 5% 함유. 가볍게 발려요.");
  seen.papers.set("111", paper);
  seen.paperQueries.set("판테놀", new Set(["panthenol skin"]));
  return seen;
}

const good: Report = {
  found: true,
  candidates: [],
  name: "시험 토너",
  brand: "시험",
  category: "토너",
  cleanser_type: null,
  ingredients: ["정제수", "글리세린", "판테놀", "1,2-헥산다이올"],
  ingredients_url: PAGE,
  other_list_url: null,
  viscosity: 1,
  moisture: 3,
  weight: 1,
  texture_from_reviews: true,
  texture_urls: [PAGE],
  concepts: [{ name: "판테놀", amount: "5%", per_extract: false, url: PAGE }],
  product_urls: [PAGE],
  evidence: [
    {
      ingredient: "판테놀",
      aliases: ["Panthenol"],
      about: "보습 성분이에요.",
      papers: [
        {
          pmid: "111",
          summary: "판테놀 크림을 30일 바르자 날아가는 수분이 줄었어요.",
          quote: "The cream significantly decreased water loss after 30 days.",
          study: "human",
          participants: 1044,
          topic: "장벽",
        },
      ],
    },
  ],
  why_stop: "다 찾았어요.",
};
const given = { task: "papers" as const, name: "시험 토너", ingredients: [], known: [] };
const check = (change: Partial<Report>, seen = seenAll(), more: Partial<Parameters<typeof checkReport>[2]> = {}) =>
  checkReport({ ...good, ...change }, seen, { ...given, ...more });
const withPaper = (change: object): Partial<Report> => ({
  evidence: [{ ...good.evidence[0], papers: [{ ...good.evidence[0].papers[0], ...change }] }],
});

test("본 자료와 맞는 보고서는 그대로 통과한다", () => {
  const { report, problems } = check({});
  assert.deepEqual(problems, []);
  assert.equal(report.ingredients.length, 4);
  assert.equal(report.evidence[0].papers[0].title, "Panthenol cream");
  assert.equal(report.evidence[0].papers[0].participants, 1044);
});

test("읽지 않은 페이지나 페이지에 없는 성분은 받지 않는다", () => {
  const unread = check({ ingredients_url: "https://made.up/page" });
  assert.equal(unread.problems.length, 1);
  assert.deepEqual(unread.report.ingredients, []);

  const invented = check({ ingredients: ["정제수", "레티놀", "비타민", "아데노신"] });
  assert.equal(invented.problems.length, 1);
  assert.deepEqual(invented.report.ingredients, []);
});

test("페이지에 없는 함량과 본 적 없는 주소는 지운다", () => {
  const { report } = check({
    concepts: [{ name: "판테놀", amount: "20%", per_extract: false, url: PAGE }],
    texture_urls: ["https://made.up"],
    product_urls: [PAGE, "https://made.up"],
  });
  assert.equal(report.concepts[0].amount, null);
  assert.equal(report.texture_from_reviews, false);
  assert.deepEqual(report.product_urls, [PAGE]);
});

test("검색 결과에 없던 논문과 초록에 없는 문장은 버리고 다시 찾게 한다", () => {
  for (const change of [
    { pmid: "999" },
    { quote: "Panthenol cures every skin disease in humans." },
    { summary: "피부를 치료해요." },
  ]) {
    const { report, problems } = check(withPaper(change));
    assert.equal(problems.length, 1, JSON.stringify(change));
    assert.deepEqual(report.evidence[0].papers, []);
  }
});

test("참가자 수는 초록에 있을 때만, 정리한 글은 정리한 글로 표시한다", () => {
  assert.equal(check(withPaper({ participants: 50 })).report.evidence[0].papers[0].participants, null);
  const seen = seenAll();
  seen.papers.set("111", { ...paper, review: true });
  assert.equal(check({}, seen).report.evidence[0].papers[0].study, "review");
});

test("논문이 없다고 하려면 검색어를 두 번은 바꿔 봐야 한다", () => {
  const none = { evidence: [{ ...good.evidence[0], papers: [] }] };
  assert.equal(check(none).problems.length, 1);
  const seen = seenAll();
  seen.paperQueries.get("판테놀")!.add("panthenol cream");
  const { report, problems } = check(none, seen);
  assert.deepEqual(problems, []);
  assert.deepEqual(report.evidence[0].papers, []);
});

test("논문을 하나도 안 찾아봤으면 돌려보내지만, 전에 찾아 둔 성분이 있으면 넘어간다", () => {
  assert.equal(check({ evidence: [] }).problems.length, 1);
  const known: Evidence[] = [
    { ingredient: "글리세린", aliases: [], about: "", papers: [] },
  ];
  assert.deepEqual(check({ evidence: [] }, seenAll(), { known }).problems, []);
});

test("등록할 때는 논문이 없어도 통과한다", () => {
  assert.deepEqual(check({ evidence: [] }, seenAll(), { task: "product" }).problems, []);
});

test("사진에서 성분을 읽었으면 웹에서 못 찾아도 다시 묻지 않는다", () => {
  const checked = check({ found: false, evidence: [] }, newSeen(), { task: "product" });
  assert.deepEqual(handoverOf(checked, "done", true, null), []);
});

test("약에는 논문을 붙이지 않고 사용자에게 넘긴다", () => {
  const checked = check({ ingredients: ["아다팔렌", "정제수"] }, seenAll(), {
    name: "디페린 겔",
    ingredients: ["아다팔렌", "정제수"],
  });
  assert.deepEqual(checked.report.evidence, []);
  assert.deepEqual(checked.problems, []);
  assert.match(handoverOf(checked, "done", true, null).join(), /처방대로/);
});

test("후보가 여럿이거나 못 찾았으면 이관 사유를 적는다", () => {
  const many = check({ found: false, candidates: ["A 토너", "B 토너"], evidence: [] });
  assert.deepEqual(many.problems, []);
  assert.match(handoverOf(many, "done", false, null)[0], /골라 주세요/);
  const nothing = check({ found: false, evidence: [] }, newSeen());
  assert.equal(nothing.problems.length, 1);
  assert.match(handoverOf(nothing, "stalled", false, null).join(), /찾지 못했어요.*새로운 자료/);
  assert.match(handoverOf(nothing, "done", false, "웹 검색 한도에 걸렸어요.")[0], /한도/);
});

test("이름에 종류가 없고 여러 종류가 나오면 하나로 정하지 않는다", () => {
  const change = { name: "자작나무 수분 선크림", brand: "라운드랩", candidates: ["라운드랩 자작나무 토너"] };
  const vague = check(change, seenAll(), { task: "product", name: "라운드랩 자작나무" });
  assert.equal(vague.report.found, false);
  assert.deepEqual(vague.report.ingredients, []);
  assert.deepEqual(vague.report.candidates, ["라운드랩 자작나무 수분 선크림", "라운드랩 자작나무 토너"]);
  assert.match(handoverOf(vague, "done", false, null)[0], /골라 주세요/);
  assert.equal(check(change, seenAll(), { name: "라운드랩 자작나무 선크림" }).report.found, true);
  assert.equal(check(change, seenAll(), { name: "라운드랩 자작나무", kindKnown: true }).report.found, true);
});

test("같은 이름인데 성분표가 다른 페이지가 있으면 뒷면과 비교하게 한다", () => {
  const seen = seenAll();
  seen.pages.set("https://b.example", "시험 토너 전성분: 병풀잎수, 부틸렌글라이콜, 정제수");
  seen.pages.set("https://c.example", "시험 토너 전성분: 정제수, 글리세린, 판테놀, 1,2-헥산다이올");
  const other = (url: string) => handoverOf(check({ other_list_url: url }, seen), "done", false, null).join();
  assert.match(other("https://b.example"), /리뉴얼/);
  assert.doesNotMatch(other("https://c.example"), /리뉴얼/);
  assert.doesNotMatch(other("https://unread.example"), /리뉴얼/);
});

test("예산은 보고서를 쓸 한 번을 남기고 멈춘다", () => {
  const used = { turns: 0, searches: 0, reads: 0, papers: 0, tokens: 0, seconds: 0 };
  const limits = LIMITS.product;
  assert.equal(overBudget(used, limits), null);
  assert.match(overBudget({ ...used, turns: limits.turns - 1 }, limits)!, /AI 호출/);
  assert.match(overBudget({ ...used, tokens: limits.tokens }, limits)!, /토큰/);
  assert.match(overBudget({ ...used, seconds: limits.seconds }, limits)!, /초/);
});

test("성분표에 없는 성분의 논문은 받지 않는다", () => {
  const seen = seenAll();
  seen.paperQueries.set("레티놀", new Set(["retinol"]));
  const { report, problems } = check(
    { evidence: [{ ...good.evidence[0], ingredient: "레티놀", aliases: ["Retinol"] }] },
    seen,
  );
  assert.deepEqual(report.evidence, []);
  assert.match(problems[0], /성분표에 있는 이름이 아니에요/);
});

test("루틴에는 오늘 피부와 이어지는 성분 논문만 붙인다", () => {
  const evidence: Evidence[] = check({}).report.evidence;
  const products = [
    { name: "토너", ingredients: ["정제수", "panthenol"] },
    { name: "크림", ingredients: ["판테놀"] },
  ];
  const linked = papersFor(products, evidence, ["건조"]);
  assert.deepEqual(linked.map(({ product, ingredient }) => [product, ingredient]), [["토너", "판테놀"]]);
  assert.deepEqual(papersFor(products, evidence, ["번들거림"]), []);
  assert.deepEqual(papersFor([{ name: "젤", ingredients: ["정제수"] }], evidence, ["건조"]), []);
});

test("이름으로 종류를 짐작할 때 브랜드보다 뒤에 적힌 말을 믿는다", () => {
  assert.equal(categoryOf("스킨1004 센텔라 앰플"), "세럼");
  assert.equal(categoryOf("시험 클렌징 밤"), "클렌징");
  assert.equal(categoryOf("시험 선 크림"), "선크림");
  assert.equal(categoryOf("시험 마스크"), null);
  assert.equal(categoryOf("바이오더마"), null);
});

test("웹이 막혀도 사진에서 성분을 읽었으면 그 까닭만 알린다", () => {
  const seen = { ...newSeen(), blocked: "웹 검색 한도에 걸렸어요." };
  const checked = check({ found: false, ingredients: [], evidence: [], concepts: [] }, seen, { task: "product" });
  assert.deepEqual(handoverOf(checked, "stalled", true, seen.blocked), [
    "웹 검색 한도에 걸렸어요. 사진에서 읽은 내용으로 채웠어요.",
  ]);
});
