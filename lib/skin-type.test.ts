import assert from "node:assert/strict";
import { test } from "node:test";
import { concernsOf, readSkinType, skinTypeLabel, type SkinType } from "./skin-type.ts";

const oily: SkinType = { base: "지성", sensitive: true, breakout: false };

test("모르는 값은 피부타입으로 받아들이지 않는다", () => {
  assert.deepEqual(readSkinType({ ...oily, extra: 1 }), oily);
  for (const value of [undefined, null, "지성", {}, { ...oily, base: "악건성" }, { ...oily, sensitive: "네" }]) {
    assert.equal(readSkinType(value), null);
  }
});

test("피부타입을 한 줄로 적는다", () => {
  assert.equal(skinTypeLabel(oily), "지성, 민감한 편");
  assert.equal(skinTypeLabel({ base: "중성", sensitive: false, breakout: false }), "중성");
});

test("불편한 데를 고른 날에는 그것만, 평소 같은 날에는 피부타입을 신경 쓴다", () => {
  assert.deepEqual(concernsOf(["건조"], oily), ["건조"]);
  assert.deepEqual(concernsOf(["괜찮음"], oily), ["번들거림", "예민"]);
  assert.deepEqual(concernsOf(["괜찮음"], null), ["괜찮음"]);
  assert.deepEqual(concernsOf(["괜찮음"], { ...oily, base: "중성", sensitive: false }), ["괜찮음"]);
});
