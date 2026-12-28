import type { ActiveSetting } from "./actives.ts";
import type { SkinType } from "./skin-type.ts";

/**
 * 사용자가 간격을 정하지 않은 액티브에 제안하는 시작 간격.
 *
 * AI에게 묻지 않고 이 표로만 정한다. 출처가 없는 액티브는 넣지 않는다. 사용자가
 * 직접 정한 간격이 언제나 먼저다. 약(아다팔렌, 벤조일퍼옥사이드)에는 쓰지 않는다.
 * 출처가 "일주일에 1~2번"처럼 폭으로 말하면 그 안에서 고른 숫자이다.
 */

const AAD = "https://www.aad.org/public/everyday-care/skin-care-secrets/anti-aging/retinoid-retinol";
const HEALTHLINE_RETINOL = "https://www.healthline.com/health/beauty-skin-care/how-often-to-use-retinol";
const HEALTHLINE_PHA = "https://www.healthline.com/health/beauty-skin-care/phas-for-your-skin-the-facts-behind-the-beauty-hype";
const CLEVELAND_ACIDS = "https://health.clevelandclinic.org/guide-to-facial-acids";
const CLEVELAND_EXFOLIATE = "https://health.clevelandclinic.org/5-ways-to-exfoliate-your-skin-without-irritation";
const CLEVELAND_VITAMIN_C = "https://health.clevelandclinic.org/vitamin-c-serum/";

type Rule = {
  usual: number;
  /** 지성이고 민감도가 높지 않을 때 */
  oily: number;
  /** 건성이거나 민감도가 높을 때. 피부타입을 모를 때도 이 값을 쓴다. */
  careful: number;
  sources: string[];
  caution?: string;
};

const STARTS: Record<string, Rule> = {
  // 하루 걸러 시작해 천천히 늘리기(AAD), 일주일에 1~2번부터(Healthline)
  레티노이드: {
    usual: 2,
    oily: 2,
    careful: 4,
    sources: [AAD, HEALTHLINE_RETINOL],
    caution:
      "임신 중에는 레티노이드를 쓰지 않아요. 피부가 자주 붉어지면 쓰기 전에 피부과에 물어봐 주세요.",
  },
  // 일주일에 1~2번. 지성은 더 자주, 건성이나 민감하면 줄이기
  AHA: { usual: 4, oily: 3, careful: 7, sources: [CLEVELAND_ACIDS, CLEVELAND_EXFOLIATE] },
  BHA: { usual: 4, oily: 3, careful: 7, sources: [CLEVELAND_EXFOLIATE] },
  // 일주일에 이어지지 않는 3일부터
  PHA: { usual: 2, oily: 2, careful: 3, sources: [HEALTHLINE_PHA] },
  // 아침마다 써도 된다. 민감하면 낮은 농도부터인데, 앱은 농도를 모를 때가 많아 하루 걸러 시작한다.
  비타민C: {
    usual: 1,
    oily: 1,
    careful: 2,
    sources: [CLEVELAND_VITAMIN_C],
    caution: "피부가 민감하면 농도가 낮은 제품부터 써 보세요.",
  },
};

export type Start = { days: number; sources: string[]; caution: string | null };

/** 이 피부에 제안하는 시작 간격. 약이거나 출처가 없으면 null */
export function startOf(active: string, skin: SkinType | null, medicine: boolean): Start | null {
  const rule = STARTS[active];
  if (!rule || medicine) return null;
  const careful = !skin || skin.base === "건성" || skin.sensitivity === "높음";
  return {
    days: careful ? rule.careful : skin.base === "지성" ? rule.oily : rule.usual,
    sources: rule.sources,
    caution: rule.caution ?? null,
  };
}

/** 사용자가 정한 간격. 없으면 시작 간격을 제안으로 표시해서 돌려준다. */
export function settingFor(
  active: string,
  settings: ActiveSetting[],
  skin: SkinType | null,
  medicine: boolean,
): ActiveSetting | null {
  const mine = settings.find(({ active_name }) => active_name === active);
  if (mine) return mine;
  const start = startOf(active, skin, medicine);
  return (
    start && { active_name: active, min_interval_days: start.days, note: "", suggested: true }
  );
}
