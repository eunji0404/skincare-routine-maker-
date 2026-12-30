import assert from "node:assert/strict";
import { test } from "node:test";
import { SENSITIVITIES, SKIN_BASES } from "./skin-type.ts";
import { settingFor, startOf } from "./start.ts";
import { ACTIVE_NAMES } from "./understand.ts";

test("민감하거나 피부타입을 모르면 더 드물게 시작하고, 출처를 함께 준다", () => {
  for (const active of ACTIVE_NAMES.filter((name) => name !== "벤조일퍼옥사이드")) {
    const unknown = startOf(active, null, false)!;
    for (const base of SKIN_BASES) {
      const days = SENSITIVITIES.map((sensitivity) => startOf(active, { base, sensitivity }, false)!.days);
      assert.ok(days[0] <= days[1] && days[1] <= days[2] && days[2] === unknown.days, active);
    }
    assert.ok(unknown.sources.every((url) => url.startsWith("https:")) && unknown.sources.length > 0);
  }
});

test("약에는 간격을 제안하지 않고, 사용자가 정한 간격이 먼저다", () => {
  assert.equal(startOf("레티노이드", null, true), null);
  assert.equal(startOf("벤조일퍼옥사이드", null, false), null);
  const mine = { active_name: "AHA", min_interval_days: 2, note: "" };
  assert.equal(settingFor("AHA", [mine], null, false), mine);
  assert.equal(settingFor("AHA", [], null, false)?.suggested, true);
});
