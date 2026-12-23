import assert from "node:assert/strict";
import { test } from "node:test";
import type { Use } from "./actives.ts";
import type { DailyLog } from "./daily-log.ts";
import { addDays } from "./date.ts";
import { goodDaysOf, symptomDaysOf } from "./good-days.ts";

/** 전날 저녁에 바른 것과 다음 날 피부를 차례로 적는다 */
function diary(days: [string[], "good" | "bad" | null][], time: Use["time"] = "pm") {
  const logs: DailyLog[] = [];
  const uses: Use[] = [];
  days.forEach(([names, result], i) => {
    const skin = result && (result === "good" ? "괜찮음" : "건조");
    const night = addDays("2026-12-01", i * 2);
    logs.push({ date: addDays(night, 1), skin_states: [], feedback: skin ? [skin] : [] });
    for (const name of names) {
      uses.push({ id: "", date: night, time, product_id: name, product_name: name, actives: [] });
    }
  });
  return goodDaysOf(logs, uses);
}
const names = (result: ReturnType<typeof diary>) =>
  result.combos.map(({ products }) => products.map(({ name }) => name).join("+"));

test("좋았던 날 함께 쓴 조합을 센다", () => {
  const result = diary([
    [["쫀쫀", "크림"], "good"],
    [["크림", "쫀쫀"], "good"],
    [["쫀쫀", "크림"], "good"],
    [["물", "크림"], "bad"],
    [["쫀쫀", "크림"], "bad"],
  ]);
  assert.deepEqual(names(result), ["쫀쫀+크림"]);
  assert.equal(result.combos[0].good, 3);
  assert.equal(result.combos[0].other, 1);
  assert.equal(result.goodDays, 3);
  assert.equal(result.otherDays, 2);
});

test("좋았던 날이 3번이 안 되면 조합을 보여 주지 않는다", () => {
  assert.deepEqual(names(diary([[["a", "b"], "good"], [["a", "b"], "good"]])), []);
});

test("늘 쓰는 조합보다 좋았던 날에 더 쓴 조합이 앞에 온다", () => {
  const result = diary([
    [["늘1", "늘2", "가끔"], "good"],
    [["늘1", "늘2", "가끔"], "good"],
    [["늘1", "늘2"], "good"],
    [["늘1", "늘2"], "bad"],
    [["늘1", "늘2"], "bad"],
  ]);
  assert.ok(names(result)[0].includes("가끔"));
});

test("전날 저녁 기록이 없는 날과 아침에 바른 제품은 세지 않는다", () => {
  assert.equal(diary([[[], "good"], [["a", "b"], null]]).goodDays, 0);
  assert.equal(diary([[["a", "b"], "good"]], "am").goodDays, 0);
});

test("한 번만 쓴 조합은 넣지 않는다", () => {
  assert.deepEqual(
    names(diary([[["a", "b"], "good"], [["c", "d"], "good"], [["e", "f"], "good"]])),
    [],
  );
});

test("이미 보여 준 제품끼리만 묶은 조합은 되풀이하지 않는다", () => {
  const result = diary([
    [["a", "b", "c"], "good"],
    [["a", "b"], "good"],
    [["a", "c"], "good"],
    [["b", "c"], "good"],
  ]);
  assert.equal(result.combos.length, 2);
});

/** 전날 아침과 저녁에 바른 것, 다음 날 무엇이 났는지 */
function symptomDiary(days: { am?: string[]; pm?: string[]; bad?: boolean; empty?: boolean }[]) {
  const logs: DailyLog[] = [];
  const uses: Use[] = [];
  days.forEach(({ am = [], pm = [], bad = false, empty = false }, i) => {
    const before = addDays("2026-12-01", i * 2);
    logs.push({
      date: addDays(before, 1),
      skin_states: [],
      feedback: empty ? [] : [bad ? "트러블" : "건조"],
    });
    const add = (time: Use["time"]) => (name: string) =>
      uses.push({ id: "", date: before, time, product_id: name, product_name: name, actives: [] });
    am.forEach(add("am"));
    pm.forEach(add("pm"));
  });
  return symptomDaysOf(logs, uses);
}

test("뭔가 난 날의 전날에 더 자주 쓴 제품만 센다", () => {
  const result = symptomDiary([
    { am: ["늘"], pm: ["새것"], bad: true },
    { am: ["늘", "새것"], pm: ["새것"], bad: true },
    { am: ["늘"], pm: ["새것", "한번"], bad: true },
    { am: ["늘"], pm: ["새것"] },
    { am: ["늘"], pm: ["다른것"] },
    { am: ["늘"], empty: true },
  ]);
  // 하루에 두 번 써도 한 번, 늘 쓰는 것과 한 번만 쓴 것은 빼고, 아무것도 안 남긴 날은 세지 않는다
  assert.deepEqual(result, {
    withSymptoms: 3,
    without: 2,
    products: [{ id: "새것", name: "새것", withSymptoms: 3, without: 1 }],
  });
});

test("뭔가 난 날이 3번이 안 되거나 비교할 날이 없으면 제품을 보여 주지 않는다", () => {
  const bad = { pm: ["a"], bad: true };
  assert.deepEqual(symptomDiary([bad, bad, {}]).products, []);
  assert.deepEqual(symptomDiary([bad, bad, bad]).products, []);
});
