import assert from "node:assert/strict";
import { test } from "node:test";
import { statusOf, type Use } from "./actives.ts";
import { CONFLICTS } from "./rules.ts";
import { ACTIVE_NAMES, activesOf, isMedicine } from "./understand.ts";

const TODAY = "2026-12-23";
const use = (date: string, ...actives: string[]): Use => ({
  id: `${date}${actives}`,
  date,
  time: "pm",
  product_id: null,
  product_name: "제품",
  actives,
});
const every = (days: number) => ({ active_name: "", min_interval_days: days, note: "" });
const status = (
  active: string,
  uses: Use[],
  interval: number | null = null,
  medicine = false,
) =>
  statusOf({ active, uses, setting: interval ? every(interval) : null, medicine, today: TODAY });

test("정한 간격이 지나기 전에는 쉬는 날이다", () => {
  const result = status("레티노이드", [use("2026-12-21", "레티노이드")], 3);
  assert.equal(result.state, "rest");
  assert.equal(result.lastUsed, "2일 전");
  assert.match(result.reasons[0], /12월 24일/);
  assert.equal(status("레티노이드", [use("2026-12-20", "레티노이드")], 3).state, "ok");
});

test("어제 AHA를 썼으면 오늘 레티노이드는 쉬는 날이다", () => {
  const result = status("레티노이드", [use("2026-12-22", "AHA")], 2);
  assert.equal(result.state, "rest");
  assert.match(result.reasons.join(" "), /어제 AHA를 썼어요/);
  assert.equal(result.sources.length, 1);
  assert.equal(status("레티노이드", [use("2026-12-21", "AHA")], 2).state, "ok");
});

test("약이면 앱이 쉬라고 하지 않고 확인하라고만 한다", () => {
  const result = status("레티노이드", [use("2026-12-22", "AHA")], 2, true);
  assert.equal(result.state, "care");
  assert.doesNotMatch(result.reasons.join(" "), /권해요/);
  // 사용자가 직접 정한 간격은 약이어도 그대로 계산한다
  assert.equal(status("레티노이드", [use("2026-12-22", "레티노이드")], 2, true).state, "rest");
});

test("아침저녁으로 나누면 되는 조합은 오늘 쓴 것만 본다", () => {
  assert.equal(status("비타민C", [use(TODAY, "레티노이드")], 1).state, "care");
  assert.equal(status("비타민C", [use("2026-12-22", "레티노이드")], 1).state, "ok");
});

test("간격을 정하지 않으면 앱이 대신 정하지 않는다", () => {
  assert.equal(status("AHA", [use("2026-12-20", "AHA")]).state, "unset");
});

test("오늘까지 7일만 센다", () => {
  const uses = [use("2026-12-16", "AHA"), use("2026-12-17", "AHA"), use(TODAY, "AHA")];
  const result = status("AHA", uses, 1);
  assert.equal(result.weekCount, 2);
  assert.equal(result.state, "used");
});

test("한 제품에 같이 든 액티브는 서로 부딪힌다고 하지 않는다", () => {
  const result = status("AHA", [use("2026-12-22", "AHA", "BHA", "레티노이드")], 1);
  assert.equal(result.state, "ok");
});

test("규칙표에는 앱이 아는 액티브와 출처만 있다", () => {
  for (const { pair, source } of CONFLICTS) {
    assert.ok(pair.every((name) => ACTIVE_NAMES.includes(name)), String(pair));
    assert.match(source, /^https:/);
  }
});

const filler = Array.from({ length: 10 }, (_, i) => `성분${i}`);

test("산도 조절용으로 조금 든 산은 액티브로 보지 않는다", () => {
  const ingredients = [...filler, "락틱애씨드"];
  assert.deepEqual(activesOf({ name: "수분 크림", ingredients }), []);
  assert.deepEqual(activesOf({ name: "AHA 7% 토너", ingredients }), ["AHA"]);
  assert.deepEqual(activesOf({ name: "크림", ingredients: [...filler, "레티놀"] }), ["레티노이드"]);
});

test("성분표가 없으면 이름으로 찾고, 있으면 광고 이름만 믿지 않는다", () => {
  assert.deepEqual(activesOf({ name: "디페린 겔", ingredients: [] }), ["레티노이드"]);
  assert.deepEqual(activesOf({ name: "비타민C 토너", ingredients: ["정제수"] }), []);
  assert.deepEqual(activesOf({ name: "Alphabet cream", ingredients: [] }), []);
});

test("약을 알아본다", () => {
  assert.ok(isMedicine({ name: "에피듀오 겔", ingredients: [] }));
  assert.ok(isMedicine({ name: "겔", ingredients: ["아다팔렌"] }));
  assert.ok(!isMedicine({ name: "레티놀 세럼", ingredients: ["레티놀"] }));
});
