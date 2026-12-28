import assert from "node:assert/strict";
import { test } from "node:test";
import { statusOf } from "./actives.ts";
import { exampleData } from "./example-data.ts";
import { goodDaysOf, symptomDaysOf } from "./good-days.ts";
import { parseLook } from "./look.ts";
import { planRoutines, stepsOf } from "./routine.ts";
import type { SkinState } from "./skin-states.ts";
import { activesOf } from "./understand.ts";

const TODAY = "2026-12-30";
const data = exampleData(TODAY);
const tonight = (states: SkinState[]) => {
  const [plan] = planRoutines({
    products: data.products,
    uses: data.product_uses,
    settings: data.active_settings,
    states,
    skin: null,
    cleanserIds: [],
    waterOnly: false,
    today: TODAY,
    now: "pm",
  });
  return stepsOf(plan, plan.picks, states, null).map(({ product }) => product.name);
};

test("발표 장면: 어제 AHA를 써서 오늘 레티노이드는 쉬는 날", () => {
  const status = statusOf({
    active: "레티노이드",
    uses: data.product_uses,
    setting: data.active_settings[0],
    medicine: false,
    today: TODAY,
  });
  assert.equal(status.state, "rest");
  assert.match(status.reasons[0], /어제 AHA를 썼어요/);
});

test("발표 장면: 피부 상태만 바꾸면 토너와 크림이 달라진다", () => {
  const dry = tonight(["건조"]);
  assert.ok(dry.includes("예시 쫀쫀 쌀토너") && dry.includes("예시 장벽 크림"));
  const oily = tonight(["번들거림"]);
  assert.ok(oily.includes("예시 물토너") && oily.includes("예시 젤크림"));
});

test("발표 장면: 좋았던 날 자주 쓴 조합이 나온다", () => {
  const { combos, goodDays } = goodDaysOf(data.daily_logs, data.product_uses);
  assert.ok(goodDays >= 3 && combos.length > 0);
  assert.ok(symptomDaysOf(data.daily_logs, data.product_uses).products.length > 0);
});

test("예시 제품은 이름만 봐도 예시이고, 앱의 규칙과 맞는다", () => {
  for (const product of data.products) {
    assert.match(product.name, /^예시 /);
    assert.deepEqual(product.actives, activesOf(product), product.name);
    assert.deepEqual(parseLook(product.look), product.look);
  }
});
