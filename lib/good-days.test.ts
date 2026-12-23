import assert from "node:assert/strict";
import { test } from "node:test";
import type { Use } from "./actives.ts";
import type { DailyLog, Morning } from "./daily-log.ts";
import { addDays } from "./date.ts";
import { goodDaysOf } from "./good-days.ts";

/** 전날 저녁에 바른 것과 다음 날 아침 피부를 차례로 적는다 */
function diary(days: [string[], Morning | null][], time: Use["time"] = "pm") {
  const logs: DailyLog[] = [];
  const uses: Use[] = [];
  days.forEach(([names, morning], i) => {
    const night = addDays("2026-12-01", i * 2);
    logs.push({ date: addDays(night, 1), skin_states: [], morning });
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
    [["쫀쫀", "크림"], "normal"],
  ]);
  assert.deepEqual(names(result), ["쫀쫀+크림"]);
  assert.equal(result.combos[0].good, 3);
  assert.equal(result.combos[0].other, 1);
  assert.equal(result.goodMornings, 3);
  assert.equal(result.otherMornings, 2);
});

test("좋았던 아침이 3번이 안 되면 조합을 보여 주지 않는다", () => {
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

test("전날 저녁 기록이 없는 아침과 아침에 바른 제품은 세지 않는다", () => {
  assert.equal(diary([[[], "good"], [["a", "b"], null]]).goodMornings, 0);
  assert.equal(diary([[["a", "b"], "good"]], "am").goodMornings, 0);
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
