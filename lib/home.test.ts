import assert from "node:assert/strict";
import { test } from "node:test";
import { statusOf, type ActiveSetting, type Use } from "./actives.ts";
import type { BoardItem } from "./board.ts";
import { homeOf } from "./home.ts";
import type { Product } from "./product.ts";
import { planRoutines } from "./routine.ts";
import type { SkinState } from "./skin-states.ts";
import { isMedicine } from "./understand.ts";

const TODAY = "2026-12-23";
const make = (id: string, category: Product["category"], more: Partial<Product> = {}): Product => ({
  id,
  name: id,
  brand: "",
  category,
  cleanser_type: null,
  ingredients: [],
  viscosity: 3,
  moisture: 3,
  weight: 3,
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
const RETINOL = make("레티놀 세럼", "세럼", { actives: ["레티노이드"] });
const NIACIN = make("나이아신아마이드 세럼", "세럼");
const CREAM = make("크림", "크림");
const DIFFERIN = make("디페린 겔", "기타", { actives: ["레티노이드"] });
const EVERY_3: ActiveSetting = { active_name: "레티노이드", min_interval_days: 3, note: "" };

const use = (product: Product, date: string): Use => ({
  id: "",
  date,
  time: "pm",
  product_id: product.id,
  product_name: product.name,
  actives: product.actives,
});

function home(
  products: Product[],
  states: SkinState[],
  { uses = [], settings = [EVERY_3] }: { uses?: Use[]; settings?: ActiveSetting[] } = {},
) {
  const board: BoardItem[] = [
    ...new Set(products.flatMap(({ actives }) => actives)),
  ].map((active) => {
    const owned = products.filter(({ actives }) => actives.includes(active));
    const medicine = owned.some(isMedicine);
    const setting = settings.find(({ active_name }) => active_name === active) ?? null;
    return {
      active,
      products: owned,
      setting,
      start: null,
      medicine,
      status: statusOf({ active, uses, setting, medicine, today: TODAY }),
      uses,
    };
  });
  const plans =
    states.length === 0
      ? []
      : planRoutines({
          products, uses, settings, states, skin: null,
          cleanserIds: [], waterOnly: false, today: TODAY, now: "pm",
        });
  return homeOf({ board, products, uses, plans, states, skin: null, today: TODAY, time: "pm" });
}

test("상태를 고르기 전에는 액티브를 정하지 않는다", () => {
  const { title, rows } = home([RETINOL, NIACIN, CREAM], []);
  assert.equal(title.join(" "), "오늘 피부 어때요?");
  assert.ok(rows.every(({ tone }) => tone !== "now"));
});

test("오늘의 조합이 고른 액티브를 제목과 목록에 보여 준다", () => {
  const { title, rows } = home([RETINOL, CREAM], ["괜찮음"]);
  assert.equal(title.join(" "), "오늘 저녁은 레티노이드 차례예요");
  assert.deepEqual([rows[0].badge, rows[0].tone], ["오늘 저녁", "now"]);
});

test("간격이 남았으면 다음 날짜를 알려 준다", () => {
  const { rows } = home([RETINOL, CREAM], ["괜찮음"], { uses: [use(RETINOL, "2026-12-22")] });
  assert.equal(rows[0].badge, "쉬는 날");
  assert.equal(rows[0].detail, "마지막 어제, 다음 12월 25일");
});

test("오늘 저녁에 이미 바른 액티브는 다시 권하지 않는다", () => {
  const { title, rows } = home([RETINOL, CREAM], ["괜찮음"], { uses: [use(RETINOL, TODAY)] });
  assert.equal(title.join(" "), "오늘 저녁에 쓸 액티브는 다 발랐어요");
  assert.equal(rows[0].badge, "오늘 썼어요");
});

test("예민한 날에는 모두 쉰다", () => {
  const { title, rows } = home([RETINOL, NIACIN, CREAM], ["예민"]);
  assert.equal(title.join(" "), "오늘은 액티브를 쉬어 가요");
  assert.ok(rows.every(({ tone }) => tone !== "now"));
});

test("약은 앱이 쉬라거나 바르라고 정하지 않는다", () => {
  const { why, rows } = home([DIFFERIN, CREAM], ["예민"], { settings: [] });
  assert.match(why, /처방받은 곳이나 약국/);
  assert.equal(rows[0].medicine, true);
  assert.notEqual(rows[0].badge, "쉬는 날");
  assert.notEqual(rows[0].tone, "now");
});
