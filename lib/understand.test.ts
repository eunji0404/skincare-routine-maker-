import assert from "node:assert/strict";
import { test } from "node:test";
import { detectActives, parsePercent, understand } from "./understand.ts";

const base = {
  name: "제품",
  category: "세럼" as const,
  cleanser_type: null,
  ingredients: [] as string[],
  concepts: [],
};
const concept = (name: string, amount: string | null = null, per_extract = false) => ({
  name,
  amount,
  per_extract,
  url: null,
});

// 성분 순서: https://skinsort.com/compare/kisocare-milt-serum-vs-anua-pdrn-hyaluronic-capsule-100-serum
const ANUA_PDRN = `Water; Butylene Glycol; Propanediol; Glycerin; Hydrolyzed Hyaluronic Acid; 1,2-Hexanediol; Niacinamide; Glyceryl Oleate; Lauryl Glucoside; Myristyl Glucoside; Polyglyceryl-6 Laurate; Hydrogenated Lecithin; Glutathione; Hydrolyzed Collagen; Sodium Hyaluronate; Coptis Japonica Root Extract; Adenosine; Melia Azadirachta Leaf Extract; Melia Azadirachta Flower Extract; Coccinia Indica Fruit Extract; Sodium DNA; Solanum Melongena Fruit Extract; Hyaluronic Acid`.split("; ");

test("PDRN 세럼은 성분으로 보면 수분 세럼이다", () => {
  const result = understand({
    ...base,
    name: "PDRN 히알루론산 캡슐 100 세럼",
    ingredients: ANUA_PDRN,
  });
  assert.equal(result.role, "수분 세럼");
  assert.equal(result.verdicts[0].line, "PDRN 효과는 보기 어려워요");
  assert.match(result.verdicts[0].reason, /23개 중 21번째/);
});

// 성분 순서: https://www.skincarisma.com/products/parnell/cicamanu-92-serum
// 함량: https://holiholic.com/products/parnell-cicamanu-92-serum-30ml
test("추출물 함량이 커 보여도 추출물 기준이라고 알려 준다", () => {
  const result = understand({
    ...base,
    name: "시카마누 92 세럼",
    ingredients: ["Water", "Butylene Glycol", "Glycerin", "1,2-Hexanediol", "Centella Asiatica Extract", "Carbomer", "Tromethamine"],
    concepts: [concept("병풀추출물", "729,707ppm", true)],
  });
  assert.equal(result.role, "수분 세럼");
  assert.equal(result.verdicts.length, 1);
  assert.match(result.verdicts[0].reason, /추출물 기준/);
});

// 성분 순서: https://www.bioderma.com.ph/our-products/hydrabio/tonique
test("바이오더마 하이드라비오 토너는 수분 토너다", () => {
  const ingredients = ["Aqua/Water/Eau", "Glycerin", "Polysorbate 20", "Disodium EDTA", "Niacinamide", "Xylitol", "Allantoin", "Fructooligosaccharides", "Mannitol"];
  assert.equal(understand({ ...base, category: "토너", ingredients }).role, "수분 토너");
});

test("공개 함량을 기준과 비교한다", () => {
  const ingredients = ["정제수", "나이아신아마이드", "글리세린"];
  const level = (amount: string, extract = false) =>
    understand({
      ...base,
      ingredients,
      concepts: [concept("나이아신아마이드", amount, extract)],
    }).verdicts[0].level;
  assert.equal(level("5%"), "good");
  assert.equal(level("1,000ppm"), "low");
  // 추출물 기준 수치는 성분 함량으로 쓰지 않는다
  assert.equal(level("5%", true), "unknown");
});

test("1% 이하 추정은 기준이 1%보다 큰 성분에만 쓴다", () => {
  const ingredients = ["정제수", "글리세린", "페녹시에탄올", "나이아신아마이드", "레티놀"];
  const [niacinamide, retinol] = understand({
    ...base,
    ingredients,
    concepts: [concept("나이아신아마이드"), concept("레티놀")],
  }).verdicts;
  assert.equal(niacinamide.level, "low");
  assert.match(niacinamide.reason, /추정/);
  assert.equal(retinol.level, "unknown");
});

test("성분표가 없거나 모르는 성분이면 판단하지 않는다", () => {
  const empty = understand({ ...base, name: "PDRN 세럼" });
  assert.equal(empty.role, null);
  assert.equal(empty.verdicts[0].level, "unknown");
  const strange = understand({ ...base, ingredients: ["정제수"], concepts: [concept("달팽이")] });
  assert.equal(strange.verdicts[0].level, "unknown");
});

test("레티노이드는 뒤쪽에 있어도 정체에 나온다", () => {
  const ingredients = [...Array(20).fill("글리세린"), "레티날"];
  assert.equal(understand({ ...base, ingredients }).role, "레티노이드가 든 세럼");
});

test("크림의 유분 성분을 구분한다", () => {
  const ingredients = ["정제수", "스쿠알란", "시어버터", "글리세린", "세테아릴알코올"];
  assert.equal(understand({ ...base, category: "크림", ingredients }).role, "유분 보습 크림");
});

test("액티브를 찾는다", () => {
  assert.deepEqual(detectActives(["살리실릭애씨드", "아스코빅 애씨드", "락틱애씨드"]), ["AHA", "BHA", "비타민C"]);
  // 산도 조절에 흔히 쓰는 시트릭애씨드, 알란토인 등은 넣지 않는다
  assert.deepEqual(detectActives(["시트릭애씨드", "알란토인", "글리세린"]), []);
});

test("함량 표기를 %로 바꾼다", () => {
  assert.equal(parsePercent("2,000ppm"), 0.2);
  assert.equal(parsePercent("5 %"), 5);
  assert.equal(parsePercent("고함량"), null);
});
