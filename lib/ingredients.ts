import data from "./ingredients.json" with { type: "json" };
import { evidenceFor, nameKey, plain, TOPICS_FOR, type Evidence, type PaperNote } from "./research.ts";
import type { SkinState } from "./skin-states.ts";

/**
 * 성분 데이터베이스. 자주 쓰는 성분의 설명과 논문 근거를 미리 모아 두었다.
 * 용제, 점증제, 보존제처럼 제품을 만드는 데 쓰는 성분은 하는 일만 적고 논문은 비워 둔다.
 *
 * 등록할 때와 추천할 때 성분 이름(다른 이름 포함)으로 꺼내 쓰기만 하고, 그때마다
 * 논문을 새로 찾지 않는다. 여기에 없는 성분은 "정보 없음"이다.
 * 성분을 더하려면 `npm run add-ingredient -- 성분이름`. 넣기 전에 사람이 읽어 본다.
 */
export const INGREDIENTS = data as Evidence[];

/** 이 성분표에서 데이터베이스에 있는 성분. 성분표에 적힌 순서대로 돌려준다. */
export function knownIngredients(ingredients: string[]): Evidence[] {
  const order = ingredients.map(nameKey);
  const place = ({ ingredient, aliases }: Evidence) =>
    Math.min(...[ingredient, ...aliases].map((name) => order.indexOf(nameKey(name))).filter((i) => i >= 0));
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

/** 이보다 짧은 이름은 띄어쓰기를 건너뛰어 찾지 않는다. "건조해 수분을"은 해수가 아니다. */
const SPACED_FROM = 4;
/** 긴 이름부터. 글리세린을 세린으로, 알파-알부틴을 알부틴으로 읽지 않는다. */
const NAMES = INGREDIENTS.flatMap(({ ingredient, aliases }) =>
  [ingredient, ...aliases].map((name) => ({ ingredient, letters: [...plain(name)] })),
)
  .filter(({ letters }) => letters.length > 1)
  .sort((a, b) => b.letters.length - a.letters.length)
  .map(({ ingredient, letters }) => ({
    ingredient,
    pattern: new RegExp(letters.join(letters.length < SPACED_FROM ? "" : "[^\\p{L}\\p{N}]*"), "gu"),
  }));

/** 글에 나오는 데이터베이스 성분 이름 */
export function mentionedIn(text: string): string[] {
  let rest = text.normalize("NFKC").toLowerCase();
  const found = new Set<string>();
  for (const { ingredient, pattern } of NAMES) {
    // 찾은 자리는 다른 글자로 메워 짧은 이름이 다시 찾지 않게 한다
    const left = rest.replace(pattern, "ᚠ");
    if (left !== rest) found.add(ingredient);
    rest = left;
  }
  return INGREDIENTS.map(({ ingredient }) => ingredient).filter((ingredient) => found.has(ingredient));
}
