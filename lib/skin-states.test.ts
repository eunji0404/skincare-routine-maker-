import assert from "node:assert/strict";
import { test } from "node:test";
import { labelsOf, problemOf, readStates, toggleSkinState } from "./skin-states.ts";

test("두 개까지 고르고, 세 번째를 누르면 먼저 고른 것이 빠진다", () => {
  const one = toggleSkinState([], "예민");
  const two = toggleSkinState(one, "트러블");
  assert.deepEqual(two, ["예민", "트러블"]);
  assert.deepEqual(toggleSkinState(two, "건조"), ["트러블", "건조"]);
  assert.deepEqual(toggleSkinState(["예민", "건조"], "트러블"), ["건조", "트러블"]);
  assert.deepEqual(toggleSkinState(two, "예민"), ["트러블"]);
});

test("좋음은 혼자만 고른다", () => {
  assert.deepEqual(toggleSkinState(["예민", "트러블"], "괜찮음"), ["괜찮음"]);
  assert.deepEqual(toggleSkinState(["괜찮음"], "건조"), ["건조"]);
});

test("예전에 세 개를 남긴 날도 하나씩 뺄 수 있다", () => {
  assert.deepEqual(toggleSkinState(["건조", "예민", "트러블"], "건조"), ["예민", "트러블"]);
});

test("고른 순서는 지키고, 화면에는 늘 같은 순서로 말한다", () => {
  assert.deepEqual(readStates(["트러블", "건조", "트러블", "없는 상태"]), ["트러블", "건조"]);
  assert.equal(labelsOf(["트러블", "건조"]), labelsOf(["건조", "트러블"]));
});

test("저장하기 전에 세 개나 좋음과 섞인 것을 막는다", () => {
  assert.equal(problemOf([]), null);
  assert.equal(problemOf(["괜찮음"]), null);
  assert.equal(problemOf(["예민", "트러블"]), null);
  assert.match(problemOf(["건조", "예민", "트러블"])!, /두 개까지/);
  assert.match(problemOf(["괜찮음", "건조"])!, /함께/);
});
