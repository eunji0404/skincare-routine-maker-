import assert from "node:assert/strict";
import { test } from "node:test";
import { factsFor, INGREDIENTS, knownIngredients, mentionedIn } from "./ingredients.ts";
import { plain, STUDIES, TOPICS } from "./research.ts";

test("성분마다 설명과 논문이 있고, 이름이 서로 겹치지 않는다", () => {
  const names = INGREDIENTS.flatMap(({ ingredient, aliases }) => [ingredient, ...aliases].map(plain));
  assert.equal(new Set(names).size, names.length);
  for (const { ingredient, about, papers } of INGREDIENTS) {
    assert.ok(about && papers.length > 0, ingredient);
    for (const { pmid, quote, summary, study, topic } of papers) {
      assert.match(pmid, /^\d+$/);
      assert.ok(quote.length > 20 && TOPICS.includes(topic), ingredient);
      assert.ok(STUDIES.some(({ key }) => key === study), ingredient);
      assert.doesNotMatch(`${about} ${summary}`, /치료|완치|안전|진단|보장|확실/);
    }
  }
});

test("다른 이름으로 적혀 있어도 찾고, 없는 성분은 넘어간다", () => {
  const found = knownIngredients(["정제수", "Niacinamide", "글리세린", "아무개추출물"]);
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
