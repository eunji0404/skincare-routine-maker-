import assert from "node:assert/strict";
import { test } from "node:test";
import { guessTexture } from "./texture.ts";

const guess = (change: Partial<Parameters<typeof guessTexture>[0]>) =>
  Object.values(guessTexture({ name: "시험", category: "크림", ingredients: [], complete: true, ...change }));

test("성분을 몰라도 종류만으로 짐작한다", () => {
  assert.deepEqual(guess({ category: "토너" }), [1, 3, 1]);
  assert.deepEqual(guess({ category: "크림" }), [3, 3, 3]);
});

test("클렌징과 기타, 종류를 모르는 제품은 짐작하지 않는다", () => {
  for (const category of ["클렌징", "기타", null] as const) {
    assert.deepEqual(guess({ category }), [null, null, null]);
  }
});

test("유분이 많은 크림은 무겁게, 적은 크림은 가볍게 본다", () => {
  assert.deepEqual(guess({ ingredients: ["정제수", "글리세린", "스쿠알란", "시어버터"] }), [4, 4, 4]);
  assert.deepEqual(guess({ ingredients: ["정제수", "글리세린", "다이메티콘", "판테놀"] }), [2, 4, 2]);
});

test("성분을 일부만 읽었으면 유분이 적다고 보지 않는다", () => {
  assert.deepEqual(guess({ ingredients: ["정제수", "글리세린"], complete: false }), [3, 3, 3]);
});

test("점증제가 든 토너는 더 쫀쫀하게, 에탄올이 앞쪽이면 덜 촉촉하게 본다", () => {
  assert.deepEqual(guess({ category: "토너", ingredients: ["정제수", "글리세린", "카보머"] }), [2, 3, 1]);
  assert.deepEqual(guess({ category: "토너", ingredients: ["정제수", "에탄올"] }), [1, 2, 1]);
  assert.deepEqual(guess({ category: "토너", ingredients: ["정제수", "세틸알코올"] }), [1, 3, 1]);
});

test("이름의 젤, 리치를 반영하고 1~5점을 벗어나지 않는다", () => {
  assert.deepEqual(guess({ name: "수분 젤 크림" }), [2, 3, 2]);
  assert.deepEqual(guess({ name: "리치 크림" }), [4, 3, 4]);
  assert.deepEqual(guess({ name: "젤 토너", category: "토너" }), [1, 3, 1]);
});
