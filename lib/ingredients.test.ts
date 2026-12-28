import assert from "node:assert/strict";
import { test } from "node:test";
import { factsFor, INGREDIENTS, knownIngredients, mentionedIn } from "./ingredients.ts";
import { nameKey, STUDIES, TOPICS } from "./research.ts";

test("성분마다 설명이 있고, 이름이 서로 겹치지 않는다", () => {
  const names = INGREDIENTS.flatMap(({ ingredient, aliases }) => [ingredient, ...aliases].map(nameKey));
  assert.equal(new Set(names).size, names.length);
  for (const { ingredient, about, papers } of INGREDIENTS) {
    assert.ok(about, ingredient);
    assert.doesNotMatch(about, /치료|완치|안전|진단|보장|확실/);
    for (const { pmid, quote, summary, study, topic } of papers) {
      assert.match(pmid, /^\d+$/);
      assert.ok(quote.length > 20 && TOPICS.includes(topic), ingredient);
      assert.ok(STUDIES.some(({ key }) => key === study), ingredient);
      assert.doesNotMatch(`${about} ${summary}`, /치료|완치|안전|진단|보장|확실/);
    }
  }
});

test("다른 이름으로 적혀 있어도 찾고, 없는 성분은 넘어간다", () => {
  const found = knownIngredients(["아무개오일", "Niacinamide", "글리세린", "아무개추출물"]);
  assert.deepEqual(found.map(({ ingredient }) => ingredient), ["나이아신아마이드", "글리세린"]);
});

test("추천에는 오늘 피부와 이어지는 성분만 넘긴다", () => {
  const list = ["글리세린", "나이아신아마이드", "레티놀"];
  assert.deepEqual(factsFor(list, ["건조"]).map(({ ingredient }) => ingredient), ["글리세린", "나이아신아마이드"]);
  const [oily] = factsFor(list, ["번들거림"]);
  assert.equal(oily.ingredient, "나이아신아마이드");
  assert.equal(oily.studies.length, 1);
});

test("이유에 나온 성분 이름을 알아본다", () => {
  assert.deepEqual(mentionedIn("병풀 추출물이 든 토너와 촉촉한 크림을 골랐어요."), ["병풀추출물"]);
});

test("예전 표기와 함량이 붙은 이름도 찾는다", () => {
  const found = knownIngredients(["디메치콘", "에칠헥실글리세린", "사이클로펜타실록산", "나이아신아마이드(2 %)"]);
  assert.deepEqual(found.map(({ ingredient }) => ingredient), [
    "다이메티콘",
    "에틸헥실글리세린",
    "사이클로펜타실록세인",
    "나이아신아마이드",
  ]);
});

test("하는 일만 적은 성분은 추천에 넘기지 않는다", () => {
  assert.deepEqual(factsFor(["정제수", "카보머", "페녹시에탄올"], ["건조", "번들거림", "예민"]), []);
});

test("다른 말에 들어 있는 짧은 성분 이름은 세지 않는다", () => {
  assert.deepEqual(mentionedIn("글리세린이 든 크림을 골랐어요."), ["글리세린"]);
  assert.deepEqual(mentionedIn("알파-알부틴 세럼"), ["알파-알부틴"]);
  assert.deepEqual(mentionedIn("오늘은 건조해 수분을 채우는 토너를 골랐어요."), []);
});
