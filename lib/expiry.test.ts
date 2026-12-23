import assert from "node:assert/strict";
import { test } from "node:test";
import { isIsoDate, todayIso } from "./date.ts";
import { expiryOf } from "./expiry.ts";

const TODAY = "2026-12-23";

test("유통기한이 지난 날부터 지난 것으로 본다", () => {
  assert.equal(expiryOf("2026-12-22", TODAY)?.state, "expired");
  assert.deepEqual(expiryOf(TODAY, TODAY), { state: "soon", label: "오늘까지" });
});

test("30일 안으로 남으면 곧 끝난다고 알려 준다", () => {
  assert.deepEqual(expiryOf("2027-01-22", TODAY), { state: "soon", label: "30일 남음" });
  assert.equal(expiryOf("2027-01-23", TODAY)?.state, "ok");
});

test("유통기한을 모르면 아무 말도 하지 않는다", () => {
  assert.equal(expiryOf(null, TODAY), null);
});

test("한국 시간으로 오늘을 정한다", () => {
  assert.equal(todayIso(new Date("2026-12-22T15:00:00Z")), "2026-12-23");
  assert.equal(todayIso(new Date("2026-12-22T14:59:00Z")), "2026-12-22");
});

test("달력에 없는 날짜는 받지 않는다", () => {
  assert.equal(isIsoDate("2027-02-28"), true);
  assert.equal(isIsoDate("2027-02-30"), false);
  assert.equal(isIsoDate("2027-13-01"), false);
  assert.equal(isIsoDate(""), false);
});
