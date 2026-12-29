import assert from "node:assert/strict";
import { test } from "node:test";
import type { ActiveSetting, Use } from "./actives.ts";
import type { Product } from "./product.ts";
import { checkPicks, focusOf, planRoutines, reasonOf, stepsOf, type RoutineInput } from "./routine.ts";
import type { SkinState } from "./skin-states.ts";
import type { Sensitivity, SkinType } from "./skin-type.ts";

const TODAY = "2026-12-23";
const make = (id: string, category: Product["category"], more: Partial<Product> = {}): Product => ({
  id,
  name: id,
  brand: "",
  category,
  cleanser_type: null,
  ingredients: [],
  viscosity: null,
  moisture: null,
  weight: null,
  estimated: false,
  source_urls: [],
  concepts: [],
  actives: [],
  look: null,
  expires_on: null,
  image_urls: [],
  created_at: "",
  ...more,
});
const feel = (viscosity: number, moisture: number, weight: number) => ({ viscosity, moisture, weight });

const VANITY = [
  make("물토너", "토너", feel(1, 2, 1)),
  make("쫀쫀토너", "토너", feel(5, 5, 3)),
  make("수분세럼", "세럼", feel(2, 4, 2)),
  make("젤크림", "크림", feel(2, 3, 1)),
  make("무거운크림", "크림", feel(4, 5, 5)),
  make("선크림", "선크림", feel(2, 3, 2)),
  make("레티놀", "세럼", { actives: ["레티노이드"] }),
  make("아하", "토너", { actives: ["AHA"] }),
  make("비타씨", "세럼", { actives: ["비타민C"] }),
  make("폼", "클렌징", { cleanser_type: "폼" }),
];
const every = (days: number, ...names: string[]): ActiveSetting[] =>
  names.map((active_name) => ({ active_name, min_interval_days: days, note: "" }));
const use = (date: string, active: string, time: Use["time"] = "pm"): Use => ({
  id: "",
  date,
  time,
  product_id: null,
  product_name: active,
  actives: [active],
});
const plan = (states: SkinState[], more: Partial<RoutineInput> = {}) =>
  planRoutines({
    products: VANITY,
    uses: [],
    settings: every(2, "레티노이드", "AHA", "비타민C"),
    states,
    skin: null,
    cleanserIds: [],
    waterOnly: false,
    today: TODAY,
    now: "am",
    ...more,
  });
const names = (list: Product[]) => list.map(({ id }) => id);

test("같은 화장대라도 피부 상태에 따라 토너와 크림이 달라진다", () => {
  const [dry] = plan(["건조"]);
  assert.deepEqual([dry.picks.토너, dry.picks.보습], ["쫀쫀토너", "무거운크림"]);
  const [oily] = plan(["번들거림"]);
  assert.deepEqual([oily.picks.토너, oily.picks.보습], ["물토너", "젤크림"]);
});

test("속은 건조하고 겉은 번들거리면 쫀쫀한 토너를 얇게, 크림은 가볍게", () => {
  const states: SkinState[] = ["건조", "번들거림"];
  const [am] = plan(states);
  assert.deepEqual([am.picks.토너, am.picks.보습], ["쫀쫀토너", "젤크림"]);
  const toner = stepsOf(am, am.picks, states, null).find(({ product }) => product.id === "쫀쫀토너");
  assert.equal(toner?.how, "얇게 한 겹만 발라요");
});

test("바르는 순서를 지키고 선크림은 아침 마지막에만 넣는다", () => {
  const [am, pm] = plan(["괜찮음"]);
  const order = names(stepsOf(am, am.picks, ["괜찮음"], null).map(({ product }) => product));
  assert.equal(order.at(-1), "선크림");
  assert.equal(pm.sunscreen, null);
});

test("어제 AHA를 썼으면 오늘 저녁에 레티노이드를 넣지 않는다", () => {
  const [, pm] = plan(["괜찮음"], { uses: [use("2026-12-22", "AHA")] });
  assert.deepEqual(names(pm.actives), []);
  assert.match(pm.resting.find(({ active }) => active === "레티노이드")!.reason, /어제 AHA/);
});

test("저녁 액티브는 하나만, 더 오래 쉰 것으로 고른다", () => {
  const uses = [use("2026-12-15", "AHA"), use("2026-12-19", "레티노이드")];
  const [, pm] = plan(["괜찮음"], { uses });
  assert.deepEqual(names(pm.actives), ["아하"]);
  assert.match(pm.resting[0].reason, /더 오래 쉰 AHA/);
});

test("비타민C는 아침에 넣고, 같은 날 저녁 레티노이드를 막지 않는다", () => {
  const [am, pm] = plan(["괜찮음"], { uses: [use("2026-12-20", "AHA")] });
  assert.deepEqual(names(am.actives), ["비타씨"]);
  assert.deepEqual(names(pm.actives), ["레티놀"]);
});

test("저녁에 물으면 오늘 저녁과 내일 아침을 짜고, 오늘 저녁 것을 내일에 반영한다", () => {
  const [pm, am] = plan(["괜찮음"], { now: "pm" });
  assert.deepEqual([pm.date, pm.time, am.date, am.time], [TODAY, "pm", "2026-12-24", "am"]);
});

test("예민한 날에는 액티브를 모두 쉰다", () => {
  for (const { actives } of plan(["예민"])) assert.equal(actives.length, 0);
});

test("예민과 다른 상태를 함께 골라도 액티브를 쉬고, 이유에 둘 다 말한다", () => {
  for (const other of ["건조", "번들거림", "트러블"] as const) {
    for (const { actives } of plan(["예민", other])) assert.equal(actives.length, 0);
  }
  // 예민 없이 고르면 쉬지 않는다
  assert.ok(plan(["건조", "트러블"]).some(({ actives }) => actives.length > 0));
  const reason = (states: SkinState[]) => {
    const [am] = plan(states);
    return reasonOf(am, stepsOf(am, am.picks, states, null), states, null, []);
  };
  assert.match(reason(["예민", "트러블"]), /^예민하고 트러블이 있는 날이라/);
  assert.match(reason(["건조", "예민"]), /^건조하고 예민한 날이라/);
  assert.match(reason(["건조", "번들거림"]), /^속은 건조하고 겉은 번들거리는 날이라/);
});

test("간격을 정하지 않으면 피부에 맞춘 시작 간격으로 짠다", () => {
  const uses = [use("2026-12-20", "레티노이드")];
  const products = VANITY.filter(({ id }) => id !== "아하");
  const pm = (skin: SkinType) => plan(["괜찮음"], { settings: [], uses, products, skin })[1];
  assert.deepEqual(names(pm(type("지성")).actives), ["레티놀"]);
  const careful = pm(type("지성", "높음"));
  assert.deepEqual(names(careful.actives), []);
  assert.match(careful.resting[0].reason, /4일마다 쓰기로 제안/);
});

test("유통기한이 지난 제품은 뺀다", () => {
  const products = VANITY.map((p) => (p.id === "쫀쫀토너" ? { ...p, expires_on: "2026-12-22" } : p));
  const [am] = plan(["건조"], { products });
  assert.equal(am.picks.토너, "물토너");
});

test("약은 루틴에 넣지 않고, 겹칠 수 있는 액티브도 뺀다", () => {
  const medicine = make("디페린 겔", "기타", { actives: ["레티노이드"], ingredients: ["아다팔렌"] });
  const [am, pm] = plan(["괜찮음"], { products: [...VANITY, medicine] });
  for (const p of [am, pm]) {
    const ids = names(stepsOf(p, p.picks, ["괜찮음"], null).map(({ product }) => product));
    assert.ok(!ids.includes("디페린 겔") && !ids.includes("레티놀") && !ids.includes("아하"));
  }
  assert.match(pm.resting.find(({ active }) => active === "AHA")!.reason, /디페린 겔을 쓰는 때/);
});

test("액티브가 든 클렌징을 쓰면 그날 쓴 것으로 친다", () => {
  const wash = make("BHA 폼", "클렌징", { cleanser_type: "폼", actives: ["BHA"] });
  const [, pm] = plan(["괜찮음"], { products: [...VANITY, wash], cleanserIds: ["BHA 폼"] });
  assert.ok(!names(pm.actives).includes("레티놀"));
});

test("폼으로 씻은 저녁에는 한 단계 더 촉촉한 쪽을 고른다", () => {
  const products = [make("산뜻", "크림", feel(3, 3, 3)), make("촉촉", "크림", feel(3, 4, 3)), VANITY.at(-1)!];
  assert.equal(plan(["괜찮음"], { products })[1].picks.보습, "산뜻");
  assert.equal(plan(["괜찮음"], { products, cleanserIds: ["폼"] })[1].picks.보습, "촉촉");
});

test("AI가 후보에 없는 제품을 고르면 받아들이지 않는다", () => {
  const [am] = plan(["건조"]);
  assert.ok(checkPicks(am, am.picks));
  assert.equal(checkPicks(am, { ...am.picks, 토너: "물토너" }), null);
  assert.equal(checkPicks(am, { ...am.picks, 보습: "레티놀" }), null);
  assert.equal(checkPicks(am, { ...am.picks, 토너: null }), null);
  assert.ok(checkPicks(am, { ...am.picks, 세럼: null }));
});

test("제품이 거의 없어도 멈추지 않고 이유를 쓴다", () => {
  const [am] = plan(["트러블"], { products: [make("크림", "크림")] });
  const steps = stepsOf(am, am.picks, ["트러블"], null);
  assert.equal(steps.length, 1);
  assert.match(reasonOf(am, steps, ["트러블"], null, []), /트러블이 있는 날/);
  assert.match(am.notes.join(), /선크림/);
});

test("추천 이유를 자연스러운 말로 쓴다", () => {
  const states: SkinState[] = ["건조"];
  const [am] = plan(states, { settings: [] });
  assert.equal(
    reasonOf(am, stepsOf(am, am.picks, states, null), states, null, []),
    "건조한 날이라 쫀쫀한 토너와 묵직한 크림을 골랐어요.",
  );
});

const type = (base: SkinType["base"], sensitivity: Sensitivity = "낮음"): SkinType => ({
  base,
  sensitivity,
});
const picked = (states: SkinState[], skin: SkinType) => {
  const [am] = plan(states, { skin });
  return [am.picks.토너, am.picks.보습];
};

test("평소 같은 날에는 피부타입에 따라 토너와 크림이 달라진다", () => {
  assert.deepEqual(picked(["괜찮음"], type("건성")), ["쫀쫀토너", "무거운크림"]);
  assert.deepEqual(picked(["괜찮음"], type("지성")), ["물토너", "젤크림"]);
  assert.deepEqual(picked(["괜찮음"], type("수부지")), ["쫀쫀토너", "젤크림"]);
});

test("오늘 고른 피부 상태가 피부타입보다 먼저다", () => {
  assert.deepEqual(picked(["건조"], type("지성")), ["쫀쫀토너", "무거운크림"]);
  assert.deepEqual(picked(["번들거림"], type("건성")), ["물토너", "젤크림"]);
});

test("불편한 날에도 비슷하게 맞는 제품끼리는 피부타입이 순서를 가른다", () => {
  const products = [make("보통", "크림", feel(3, 4, 3)), make("묵직", "크림", feel(5, 5, 5))];
  const cream = (base: SkinType["base"]) =>
    plan(["건조"], { products, skin: type(base) })[0].picks.보습;
  assert.deepEqual([cream("건성"), cream("지성")], ["묵직", "보통"]);
});

test("민감도가 높다고 액티브를 늘 쉬게 하지는 않고, 적은 양부터 바르게 한다", () => {
  const skin = type("복합성", "높음");
  const [am] = plan(["괜찮음"], { skin });
  assert.deepEqual(names(am.actives), ["비타씨"]);
  const step = stepsOf(am, am.picks, ["괜찮음"], skin).find(({ product }) => product.id === "비타씨");
  assert.equal(step?.how, "적은 양부터 발라요");
});

test("민감도가 높으면 수분, 진정 쪽 세럼이 있을 때 그것을 고른다", () => {
  const products = [
    make("그냥세럼", "세럼", feel(3, 3, 2)),
    make("순한세럼", "세럼", { ...feel(2, 4, 2), ingredients: ["정제수", "글리세린", "소듐하이알루로네이트", "판테놀"] }),
  ];
  const serum = (sensitivity: Sensitivity) =>
    plan(["괜찮음"], { products, skin: type("복합성", sensitivity) })[0].picks.세럼;
  assert.deepEqual([serum("낮음"), serum("높음")], ["그냥세럼", "순한세럼"]);
});

test("민감도가 높을수록 예민한 날에 맞는 발림감 쪽으로 옮겨 간다", () => {
  const products = [
    make("가벼움", "크림", feel(2, 2, 1)),
    make("조금순함", "크림", feel(2.15, 2.3, 1.3)),
    make("순함", "크림", feel(2.35, 2.7, 1.7)),
  ];
  const cream = (sensitivity: Sensitivity) =>
    plan(["괜찮음"], { products, skin: type("지성", sensitivity) })[0].picks.보습;
  assert.deepEqual([cream("낮음"), cream("보통"), cream("높음")], ["가벼움", "조금순함", "순함"]);
});

test("평소 같은 날의 이유에는 피부타입을 쓴다", () => {
  const skin = type("지성");
  const [am] = plan(["괜찮음"], { skin, settings: [] });
  assert.equal(
    reasonOf(am, stepsOf(am, am.picks, ["괜찮음"], skin), ["괜찮음"], skin, []),
    "평소 같은 날이라 지성 피부에 맞춰 물 같은 토너와 가벼운 크림을 골랐어요.",
  );
});

const DIFFERIN = make("디페린 겔", "기타", { actives: ["레티노이드"], ingredients: ["아다팔렌"] });
const took = (date: string): Use => ({
  id: "",
  date,
  time: "pm",
  product_id: DIFFERIN.id,
  product_name: DIFFERIN.name,
  actives: DIFFERIN.actives,
});
const withMedicine = (days: number, uses: Use[], more: Partial<RoutineInput> = {}) =>
  plan(["괜찮음"], {
    products: [...VANITY, DIFFERIN],
    settings: every(days, "레티노이드"),
    uses,
    skin: type("지성"),
    now: "pm",
    ...more,
  });

test("약은 적어 둔 간격으로 쓰는 날을 셈하고, 그 저녁에는 다른 액티브를 쉰다", () => {
  const [pm, am] = withMedicine(3, [took("2026-12-20")]);
  assert.deepEqual([names(pm.medicines), names(pm.actives)], [["디페린 겔"], []]);
  const steps = stepsOf(pm, pm.picks, ["괜찮음"], null);
  assert.ok(!steps.some(({ product }) => product.id === "디페린 겔"));
  assert.equal(focusOf(pm, steps, ["괜찮음"]).name, "디페린 겔");
  assert.deepEqual(names(am.medicines), []);
});

test("약을 쓰기 전날과 다음 날에는 겹치는 액티브를 넣지 않고, 사이 날에는 넣는다", () => {
  const [before] = withMedicine(3, [took("2026-12-21")]);
  assert.deepEqual(names(before.actives), []);
  assert.match(before.resting.find(({ active }) => active === "AHA")!.reason, /내일이 디페린 겔을/);
  const [after] = withMedicine(4, [took("2026-12-22")]);
  assert.deepEqual(names(after.actives), []);
  const [between] = withMedicine(4, [took("2026-12-21")]);
  assert.deepEqual(names(between.actives), ["아하"]);
});

test("약의 간격을 적지 않으면 앱이 쓰는 날을 정하지 않는다", () => {
  const [pm] = withMedicine(3, [took("2026-12-10")], { settings: [] });
  assert.deepEqual([names(pm.medicines), names(pm.actives)], [[], []]);
  assert.match(pm.resting.find(({ active }) => active === "AHA")!.reason, /확인해 주세요/);
});

test("당기기 쉬운 액티브를 쓰는 저녁에는 한 단계 더 촉촉하게 고른다", () => {
  const creams = [make("산뜻", "크림", feel(3, 3, 3)), make("촉촉", "크림", feel(3, 4, 3))];
  const cream = (products: Product[]) => plan(["괜찮음"], { products })[1].picks.보습;
  const retinol = VANITY.find(({ id }) => id === "레티놀")!;
  assert.deepEqual([cream(creams), cream([...creams, retinol])], ["산뜻", "촉촉"]);
});

const BHA = make("바하", "토너", { actives: ["BHA"], ingredients: ["정제수", "살리실릭애씨드"] });

test("번들거리는 날에는 근거가 있는 BHA를 먼저 고르되, 바로 전에 썼으면 번갈아 쓴다", () => {
  const products = [...VANITY.filter(({ id }) => id !== "아하"), BHA];
  const night = (uses: Use[]) =>
    names(plan(["번들거림"], { products, uses, settings: every(2, "레티노이드", "BHA") })[1].actives);
  assert.deepEqual(night([use("2026-12-10", "레티노이드"), use("2026-12-08", "BHA")]), ["바하"]);
  assert.deepEqual(night([use("2026-12-10", "레티노이드"), use("2026-12-15", "BHA")]), ["레티놀"]);
});

test("나이아신아마이드 세럼은 쉬는 날 없이 먼저 고르고, 예민한 날에는 앞세우지 않는다", () => {
  const niacinamide = make("나이아신 세럼", "세럼", {
    ...feel(2, 3, 2),
    ingredients: ["정제수", "나이아신아마이드", "글리세린"],
  });
  const products = [make("그냥세럼", "세럼", feel(3, 3, 2)), niacinamide, ...VANITY.slice(0, 7)];
  const [am, pm] = plan(["괜찮음"], { products });
  assert.deepEqual([am.picks.세럼, pm.picks.세럼], ["나이아신 세럼", "나이아신 세럼"]);
  assert.equal(focusOf(am, stepsOf(am, am.picks, ["괜찮음"], null), ["괜찮음"]).name, "나이아신아마이드");
  assert.notEqual(plan(["예민"], { products })[0].picks.세럼, "나이아신 세럼");
});
