import assert from "node:assert/strict";
import { test } from "node:test";
import { currentSlot, monthDays, shiftMonth } from "./date.ts";

test("자정이 지나도 새벽 4시까지는 전날 저녁이다", () => {
  const at = (time: string) => currentSlot(new Date(`2026-12-23T${time}:00+09:00`));
  assert.deepEqual(at("00:30"), { date: "2026-12-22", time: "pm" });
  assert.deepEqual(at("04:00"), { date: "2026-12-23", time: "am" });
  assert.deepEqual(at("12:00"), { date: "2026-12-23", time: "pm" });
});

test("달력은 1일의 요일에 맞춰 시작한다", () => {
  // 2026년 12월 1일은 화요일
  const days = monthDays("2026-12-23");
  assert.deepEqual(days.slice(0, 3), [null, null, "2026-12-01"]);
  assert.equal(days.at(-1), "2026-12-31");
});

test("해가 바뀌는 달로도 옮긴다", () => {
  assert.equal(shiftMonth("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftMonth("2027-01-15", -1), "2026-12-01");
});
