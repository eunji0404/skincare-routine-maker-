import data from "./ingredients.json" with { type: "json" };
import { evidenceFor, plain, TOPICS_FOR, type Evidence, type PaperNote } from "./research.ts";
import type { SkinState } from "./skin-states.ts";

/**
 * 성분 데이터베이스. 자주 쓰는 성분의 설명과 논문 근거를 미리 모아 두었다.
 *
 * 등록할 때와 추천할 때 성분 이름(다른 이름 포함)으로 꺼내 쓰기만 하고, 그때마다
 * 논문을 새로 찾지 않는다. 여기에 없는 성분은 "정보 없음"이다.
 * 성분을 더하려면 `npm run add-ingredient -- 성분이름`. 넣기 전에 사람이 읽어 본다.
 */
export const INGREDIENTS = data as Evidence[];

/** 이 성분표에서 데이터베이스에 있는 성분. 성분표에 적힌 순서대로 돌려준다. */
export function knownIngredients(ingredients: string[]): Evidence[] {
  const order = ingredients.map(plain);
  const place = ({ ingredient, aliases }: Evidence) =>
    Math.min(...[ingredient, ...aliases].map((name) => order.indexOf(plain(name))).filter((i) => i >= 0));
  return evidenceFor(ingredients, INGREDIENTS).sort((a, b) => place(a) - place(b));
}

export type Fact = { ingredient: string; about: string; studies: string[] };

/** 추천 이유를 쓰는 AI에게 넘길 근거. 오늘 피부 상태와 이어지는 성분만 고른다. */
export function factsFor(ingredients: string[], states: SkinState[], max = 3): Fact[] {
  const topics = new Set(states.flatMap((state) => TOPICS_FOR[state]));
  const related = ({ topic }: PaperNote) => topics.has(topic);
  return knownIngredients(ingredients)
    .filter(({ papers }) => papers.some(related))
    .slice(0, max)
    .map(({ ingredient, about, papers }) => ({
      ingredient,
      about,
      studies: papers.filter(related).map(({ summary }) => summary),
    }));
}

/** 글에 나오는 데이터베이스 성분 이름 */
export function mentionedIn(text: string): string[] {
  const written = plain(text);
  return INGREDIENTS.filter(({ ingredient, aliases }) =>
    [ingredient, ...aliases].some((name) => plain(name).length > 1 && written.includes(plain(name))),
  ).map(({ ingredient }) => ingredient);
}
