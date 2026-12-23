/**
 * 함께 쓰면 자극이 될 수 있는 액티브 조합.
 * AI에게 묻지 않고 이 표로만 판단한다. 출처가 없는 조합은 넣지 않는다.
 *
 * PHA와 비타민C + 벤조일퍼옥사이드는 자극이 된다는 근거를 찾지 못해 넣지 않았다.
 */

const YAHOO_ACIDS = "https://www.yahoo.com/lifestyle/ahas-bhas-vs-retinol-dermatologists-070400368.html";
const YAHOO_GUIDE = "https://www.yahoo.com/lifestyle/complete-guide-skin-care-combinations-161449417.html";
const SKIN_FOUNDATION = "https://www.britishskinfoundation.org.uk/resources/which-pharmaceutical-skincare-you-shouldnt-mix-and-why";

export type Conflict = {
  pair: readonly [string, string];
  /**
   * day: 같은 날 쓰지 않는다. 기획서대로 다음 날까지 쉬기를 권한다.
   *      (출처는 "같은 밤에 쓰지 말고 번갈아"까지만 말하므로 이 앱이 더 조심하는 것이다.)
   * routine: 아침과 저녁으로 나눈다.
   */
  apart: "day" | "routine";
  source: string;
};

export const CONFLICTS: Conflict[] = [
  // 피부과 전문의 Nazarian, Obioha: 같은 밤에 쓰지 말고 번갈아 쓰기
  { pair: ["레티노이드", "AHA"], apart: "day", source: YAHOO_ACIDS },
  { pair: ["레티노이드", "BHA"], apart: "day", source: YAHOO_ACIDS },
  // 레티놀은 밤, 벤조일퍼옥사이드와 비타민C는 아침
  { pair: ["레티노이드", "벤조일퍼옥사이드"], apart: "routine", source: SKIN_FOUNDATION },
  { pair: ["레티노이드", "비타민C"], apart: "routine", source: SKIN_FOUNDATION },
  { pair: ["AHA", "비타민C"], apart: "routine", source: SKIN_FOUNDATION },
  { pair: ["BHA", "비타민C"], apart: "routine", source: YAHOO_GUIDE },
  // 둘 다 자극이 될 수 있어 따로 쓰기를 권한다
  { pair: ["AHA", "BHA"], apart: "routine", source: YAHOO_GUIDE },
  { pair: ["AHA", "벤조일퍼옥사이드"], apart: "routine", source: YAHOO_GUIDE },
  { pair: ["BHA", "벤조일퍼옥사이드"], apart: "routine", source: YAHOO_GUIDE },
];

/** 이 액티브와 부딪히는 조합과 상대 액티브 */
export function conflictsOf(active: string): (Conflict & { other: string })[] {
  return CONFLICTS.flatMap((conflict) => {
    const [a, b] = conflict.pair;
    if (a === active) return [{ ...conflict, other: b }];
    if (b === active) return [{ ...conflict, other: a }];
    return [];
  });
}
