/**
 * 광고 이름이 아니라 전성분으로 "이 제품이 실제로 무엇인지" 정리한다.
 *
 * 판단은 AI가 아니라 이 파일의 표와 규칙이 한다. AI는 성분표, 광고 성분,
 * 공개된 함량을 찾아 오기만 한다. 6단계 추천도 이 결과를 재료로 쓴다.
 *
 * 전성분표를 읽는 규칙
 * - 함량이 많은 것부터 적는다. 단, 1% 이하 성분은 순서와 상관없이 적을 수 있다.
 *   화장품법 시행규칙 별표 4 제3호: https://www.law.go.kr/flDownload.do?flSeq=56172525
 * - 그래서 순서만으로 정확한 함량은 알 수 없다. 다만 최대 1%까지만 쓰는 성분
 *   (LIMITED_TO_ONE)보다 뒤에 적혔으면 1% 이하라고 볼 수 있다.
 */
import type { Concept, ProductInput } from "./product";

/** 페녹시에탄올 최대 1.0%: https://health.ec.europa.eu/publications/phenoxyethanol_en */
const LIMITED_TO_ONE = /페녹시에탄올|phenoxyethanol/i;

const KR_FUNCTIONAL_LIST = "https://ithecell.com/posts/functional-cosmetics-exempt-list/";
const VITAMIN_C_REVIEW = "https://pmc.ncbi.nlm.nih.gov/articles/PMC5605218/";

type Rule = {
  label: string;
  /** 광고 문구나 제품 이름에서 찾는 말 */
  concept: RegExp;
  /** 전성분표에서 찾는 이름 */
  ingredient: RegExp;
  source: string;
} & (
  | {
      /** 이만큼은 들어야 효과를 기대하는 함량(%) */
      kind: "dose";
      minPercent: number;
    }
  /** 발라서 효과를 본다는 근거가 아직 부족한 성분 */
  | { kind: "weak"; why: string }
  /** 함량 기준은 없지만 도움이 된다는 근거가 있는 성분 */
  | { kind: "helps"; line: string; why?: string }
);

/**
 * 광고에 자주 나오는 성분. 위에 있을수록 먼저 찾으므로 좁은 이름을 위에 둔다.
 * KR_FUNCTIONAL_LIST: 식약처 고시 기능성 원료 함량을 정리한 글 (고시 원문은 아님)
 */
const RULES: Rule[] = [
  {
    label: "PDRN",
    concept: /pdrn|피디알엔|연어\s*(dna|디엔에이|주사)|sodium dna|(소듐|소디움)\s*(dna|디엔에이)/i,
    ingredient: /(소듐|소디움)\s*(dna|디엔에이)|sodium\s*dna|폴리데옥시리보뉴클레오타이드|polydeoxyribonucleotide/i,
    kind: "weak",
    why: "분자가 커서 바르는 것만으로는 피부 속까지 들어가기 어렵고, 바르는 제품의 근거는 아직 작은 연구뿐이에요.",
    source: "https://www.dermatologytimes.com/view/social-media-mythbusters-pdrn-serums",
  },
  {
    label: "콜라겐",
    concept: /콜라겐|collagen/i,
    ingredient: /콜라겐|collagen/i,
    kind: "weak",
    why: "발라도 피부 콜라겐이 늘어난다는 근거는 부족하고, 주로 보습을 도와요.",
    source: "https://www.aol.com/articles/collagen-skin-derms-discuss-miracle-232534002.html",
  },
  {
    label: "나이아신아마이드",
    concept: /나이아신아마이드|니아신아마이드|niacinamide/i,
    ingredient: /나이아신아마이드|니아신아마이드|niacinamide/i,
    kind: "dose",
    minPercent: 2,
    source: KR_FUNCTIONAL_LIST,
  },
  {
    label: "아스코빌글루코사이드",
    concept: /아스코빌\s*글루코사이드|ascorbyl glucoside/i,
    ingredient: /아스코빌\s*글루코사이드|ascorbyl glucoside/i,
    kind: "dose",
    minPercent: 2,
    source: KR_FUNCTIONAL_LIST,
  },
  {
    label: "순수 비타민C",
    concept: /비타민\s*c|vitamin\s*c|아스코빅\s*애씨드|ascorbic acid/i,
    // 유도체는 기준 함량이 서로 달라서 순수 비타민C만 본다
    ingredient: /^(l-)?(아스코빅\s*애씨드|ascorbic acid)$/i,
    kind: "dose",
    minPercent: 8,
    source: VITAMIN_C_REVIEW,
  },
  {
    label: "레티놀",
    concept: /레티놀|retinol/i,
    ingredient: /^(레티놀|retinol)$/i,
    kind: "dose",
    // 2,500 IU/g. 레티놀 1 IU = 0.3㎍ 이므로 0.075%
    minPercent: 0.075,
    source: KR_FUNCTIONAL_LIST,
  },
  {
    label: "아데노신",
    concept: /아데노신|adenosine/i,
    ingredient: /^(아데노신|adenosine)$/i,
    kind: "dose",
    minPercent: 0.04,
    source: KR_FUNCTIONAL_LIST,
  },
  {
    label: "히알루론산",
    concept: /히알루론|hyaluron/i,
    ingredient: /하이알루로|히알루론|hyaluron/i,
    kind: "helps",
    line: "히알루론산은 수분을 채우는 데 도움이 돼요",
    source: "https://www.dermatologytimes.com/view/social-media-mythbusters-pdrn-serums",
  },
  {
    label: "병풀추출물",
    concept: /병풀|시카|센텔라|centella|cica/i,
    ingredient: /병풀|centella/i,
    kind: "helps",
    line: "병풀추출물은 보습과 진정을 도울 수 있어요",
    why: "병풀추출물 5% 크림을 4주 바른 25명 연구에서 피부 수분이 늘었어요.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4852572/",
  },
];

/**
 * 루틴을 짤 때 따로 관리해야 하는 액티브. 기획서의 종류와 같다.
 * product는 제품 이름에서 찾는 말이다. 약은 상품 이름으로도 찾는다.
 */
const ACTIVES: { name: string; ingredient: RegExp; product: RegExp }[] = [
  {
    name: "레티노이드",
    ingredient: /레티놀|레티날|레티닐|레티노에이트|아다팔렌|트레티노인|retin(ol|al|yl)|retinoate|adapalene|tretinoin/i,
    product: /레티놀|레티날|레티노이드|아다팔렌|트레티노인|디페린|에피듀오|스티바에이|retin(ol|al)|adapalene|tretinoin|differin|epiduo/i,
  },
  {
    name: "AHA",
    ingredient: /글라이콜릭애씨드|글리콜릭애씨드|락틱애씨드|만델릭애씨드|(glycolic|lactic|mandelic) acid/i,
    product: /(^|[^a-z])aha([^a-z]|$)|아하|글라이콜릭|글리콜릭|락틱|만델릭|glycolic|lactic|mandelic/i,
  },
  {
    name: "BHA",
    ingredient: /살리실릭애씨드|(^|[^a-z])salicylic acid|베타인살리실레이트|betaine salicylate/i,
    product: /(^|[^a-z])bha([^a-z]|$)|바하|살리실릭|salicylic/i,
  },
  {
    name: "PHA",
    ingredient: /글루코노락톤|락토바이오닉애씨드|gluconolactone|lactobionic acid/i,
    product: /(^|[^a-z])pha([^a-z]|$)|글루코노락톤|gluconolactone/i,
  },
  {
    name: "비타민C",
    ingredient: /아스코빅애씨드|아스코빌|ascorbic acid|ascorb(yl|ate)/i,
    product: /비타민\s*c|비타\s*c|vita(min)?\s*c([^a-z]|$)|아스코빅|ascorbic/i,
  },
  {
    name: "벤조일퍼옥사이드",
    ingredient: /벤조일퍼옥사이드|benzoyl peroxide/i,
    product: /벤조일|벤작|듀악|에피듀오|benzoyl|epiduo|duac/i,
  },
];
export const ACTIVE_NAMES = ACTIVES.map(({ name }) => name);

/** 처방약이나 일반의약품에 쓰는 성분과 상품 이름. 앱이 쓰는 주기를 권하지 않는다. */
const MEDICINE =
  /아다팔렌|트레티노인|타자로텐|벤조일\s*퍼옥사이드|디페린|에피듀오|스티바에이|벤작|듀악|adapalene|tretinoin|tazarotene|benzoyl peroxide|differin|epiduo|duac/i;

/** 이보다 뒤에 적힌 산이나 비타민C는 적은 양을 다른 목적으로 넣었을 때가 많다 */
const FRONT = 10;
/** 적게 들어도 쉬는 날을 챙겨야 하는 액티브 */
const ALWAYS_WATCH = ["레티노이드", "벤조일퍼옥사이드"];

export const HUMECTANT =
  /글리세린|글라이콜|프로판다이올|헥산다이올|히알루론|하이알루로|판테놀|베타인$|트레할로스|소르비톨|자일리톨|소듐피씨에이|우레아|glycerin|glycol|propanediol|hexanediol|hyaluron|panthenol|^betaine$|trehalose|sorbitol|xylitol|sodium pca|^urea$/i;
export const EMOLLIENT =
  /오일|버터|스쿠알란|스쿠알렌|트라이글리세라이드|다이메티콘|왁스|세테아릴알코올|세틸알코올|바셀린|페트롤라툼|세라마이드|\boil\b|butter|squalane|triglyceride|dimethicone|\bwax\b|cetearyl alcohol|cetyl alcohol|petrolatum|ceramide/i;

export type Verdict = {
  label: string;
  level: "good" | "low" | "hard" | "unknown";
  /** 한 줄 결론 (예: PDRN 효과는 보기 어려워요) */
  line: string;
  reason: string;
  /** 판단 기준의 출처 */
  source: string | null;
  /** 함량이 적혀 있던 페이지 */
  amountUrl: string | null;
};

export type Understanding = {
  /** 성분으로 본 정체 (예: 수분 세럼). 정보가 부족하면 null */
  role: string | null;
  verdicts: Verdict[];
  /** 어떻게 쓰면 좋은지 */
  tip: string | null;
};

type Input = Pick<
  ProductInput,
  "name" | "category" | "cleanser_type" | "ingredients" | "concepts"
>;

/** 성분표에 들어 있는 액티브. 띄어쓰기가 달라도 찾는다. */
export function detectActives(ingredients: string[]): string[] {
  return ACTIVES.filter(({ ingredient }) =>
    ingredients.some((item) => matches(ingredient, item)),
  ).map(({ name }) => name);
}

/**
 * 기록판에서 관리할 액티브.
 * 레티노이드와 벤조일퍼옥사이드는 적은 양도 챙기고, 나머지는 성분표 앞쪽에
 * 있거나 제품 이름, 광고에서 앞세울 때만 넣는다. 성분표가 없으면 이름으로 찾는다.
 */
export function activesOf({
  name,
  ingredients,
  concepts = [],
}: {
  name: string;
  ingredients: string[];
  concepts?: Pick<Concept, "name">[];
}): string[] {
  const claims = [name, ...concepts.map((concept) => concept.name)];
  const anywhere = detectActives(ingredients);
  const front = detectActives(ingredients.slice(0, FRONT));
  return ACTIVES.filter((active) => {
    const claimed = claims.some((claim) => matches(active.product, claim));
    if (ingredients.length === 0) return claimed;
    if (!anywhere.includes(active.name)) return claimed && MEDICINE.test(name);
    return claimed || ALWAYS_WATCH.includes(active.name) || front.includes(active.name);
  }).map((active) => active.name);
}

/**
 * 쉬는 날 없이 매일 쓸 수 있는 액티브. 간격을 묻지 않고, 액티브를 쓰는 날에도 받쳐 주는
 * 자리에 놓는다. 저장하지 않고 성분표에서 그때그때 읽으므로 전에 등록한 제품에도 통한다.
 * 근거: 2% 이상을 하루 두 번 바른 연구들 (lib/ingredients.json 의 나이아신아마이드)
 */
const DAILY_ACTIVES = ["나이아신아마이드"];

/** 제품에 든 매일 쓰는 액티브. 앞쪽에 있거나 이름, 광고에서 앞세우고, 적게 든 것 같지 않을 때만 */
export function dailyActivesOf(product: Input): string[] {
  const verdicts = understand(product).verdicts;
  return DAILY_ACTIVES.filter((name) => {
    const rule = RULES.find(({ label }) => label === name)!;
    const has = (list: string[]) => list.some((item) => matches(rule.ingredient, item));
    const verdict = verdicts.find(({ label }) => label === name);
    if (product.ingredients.length === 0) return rule.concept.test(product.name);
    if (!has(product.ingredients) || verdict?.level === "low") return false;
    return Boolean(verdict) || has(product.ingredients.slice(0, FRONT));
  });
}

/** 이 액티브에 해당하는 성분 이름만 고른다 */
export function activeIngredients(ingredients: string[]): string[] {
  return ingredients.filter((item) => detectActives([item]).length > 0);
}

/** 처방약이나 일반의약품으로 보이는 제품인지 */
export function isMedicine({
  name,
  ingredients,
}: {
  name: string;
  ingredients: string[];
}): boolean {
  return [name, ...ingredients].some((text) => matches(MEDICINE, text));
}

/** "2,000ppm", "5%" 같은 글을 %로 바꾼다. 읽을 수 없으면 null */
export function parsePercent(text: string | null): number | null {
  const found = text?.match(/(\d[\d,]*(?:\.\d+)?)\s*(ppm|%|퍼센트)/i);
  if (!found) return null;
  const value = Number(found[1].replaceAll(",", ""));
  return found[2].toLowerCase() === "ppm" ? value / 10_000 : value;
}

export function understand(product: Input): Understanding {
  const verdicts = conceptsOf(product).map((concept) =>
    judge(concept, product.ingredients),
  );
  const { role, tip } = roleOf(product, verdicts);
  return { role, tip, verdicts };
}

/** AI가 찾은 광고 성분에, 제품 이름에 들어 있는 성분을 더한다 */
function conceptsOf(product: Input): Concept[] {
  const fromName = RULES.filter(({ concept }) => concept.test(product.name)).map(
    ({ label }): Concept => ({ name: label, amount: null, per_extract: false, url: null }),
  );
  const seen = new Set<string>();
  return [...product.concepts, ...fromName].filter(({ name }) => {
    const key = ruleFor(name)?.label ?? name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function ruleFor(conceptName: string): Rule | undefined {
  return RULES.find(({ concept }) => concept.test(conceptName));
}

function judge(concept: Concept, ingredients: string[]): Verdict {
  const rule = ruleFor(concept.name);
  const label = rule?.label ?? concept.name;
  const verdict = (
    level: Verdict["level"],
    line: string,
    ...reasons: (string | null)[]
  ): Verdict => ({
    label,
    level,
    line,
    reason: reasons.filter(Boolean).join(" "),
    source: rule?.source ?? null,
    amountUrl: concept.amount ? concept.url : null,
  });

  const amount = concept.amount
    ? concept.per_extract
      ? `공개된 수치는 ${concept.amount}인데, 추출물 기준이라 실제 성분은 더 적을 수 있어요.`
      : `공개된 함량은 ${concept.amount}예요.`
    : "함량은 공개된 걸 찾지 못했어요.";

  if (!rule) {
    return verdict(
      "unknown",
      `${label} 효과는 판단할 자료가 없어요`,
      amount,
    );
  }

  const index = ingredients.findIndex((item) => matches(rule.ingredient, item));
  if (ingredients.length === 0) {
    return verdict("unknown", `${label}: 성분표가 없어서 판단하기 어려워요`, amount);
  }
  if (index === -1) {
    return verdict(
      "unknown",
      `성분표에서 ${label}${objectParticle(label)} 찾지 못했어요`,
      "다른 이름이나 비슷한 성분으로 적혀 있을 수 있어요.",
    );
  }
  const position = `성분표 ${ingredients.length}개 중 ${index + 1}번째에 적혀 있어요.`;

  if (rule.kind === "weak") {
    return verdict("hard", `${label} 효과는 보기 어려워요`, rule.why, position, amount);
  }
  if (rule.kind === "helps") {
    return verdict(
      "good",
      rule.line,
      rule.why ?? null,
      position,
      concept.amount && amount,
    );
  }

  const standard = `효과를 기대하는 기준은 ${rule.minPercent}% 이상이에요.`;
  const percent = concept.per_extract ? null : parsePercent(concept.amount);
  if (percent !== null) {
    return percent >= rule.minPercent
      ? verdict("good", `${label}${subjectParticle(label)} 기준만큼 들어 있어요`, amount, standard)
      : verdict("low", `${label} 효과를 보기엔 적게 들어 있어요`, amount, standard);
  }

  const limit = ingredients.findIndex((item) => LIMITED_TO_ONE.test(item));
  if (limit !== -1 && index > limit && rule.minPercent > 1) {
    return verdict(
      "low",
      `${label} 효과를 보기엔 적게 든 것 같아요`,
      `추정: 최대 1%까지만 쓰는 페녹시에탄올보다 뒤에 적혀 있어서 1% 이하로 보여요.`,
      standard,
    );
  }
  return verdict(
    "unknown",
    `${label}${subjectParticle(label)} 얼마나 들었는지 알 수 없어요`,
    position,
    amount,
    standard,
  );
}

function roleOf(
  { category, cleanser_type, ingredients }: Input,
  verdicts: Verdict[],
): Pick<Understanding, "role" | "tip"> {
  if (category === "클렌징") {
    return { role: cleanser_type ? `클렌징 ${cleanser_type}` : "클렌징", tip: null };
  }
  if (category === "선크림") return { role: "선크림", tip: null };

  const thing = category === "기타" ? "제품" : category;

  // 액티브는 쉬는 날을 챙겨야 하므로 정체에서 빠뜨리지 않는다.
  // AHA 같은 산은 적은 양을 산도 조절에 쓰기도 해서 앞쪽에 있을 때만 정체로 본다.
  const always = detectActives(ingredients).filter((name) =>
    ALWAYS_WATCH.includes(name),
  );
  const active = always[0] ?? detectActives(ingredients.slice(0, FRONT))[0];
  if (active) {
    return {
      role: `${active}${subjectParticle(active)} 든 ${thing}`,
      tip: "마지막으로 쓴 날을 확인하고 쓰세요. 다른 액티브와 같은 날 겹치지 않는 게 좋아요.",
    };
  }

  const enough = verdicts.find(
    ({ level, label }) =>
      level === "good" && RULES.some((r) => r.label === label && r.kind === "dose"),
  );
  if (enough) return { role: `${enough.label} ${thing}`, tip: null };

  const main = frontIngredients(ingredients);
  const humectants = main.filter((item) => matches(HUMECTANT, item)).length;
  const emollients = main.filter((item) => matches(EMOLLIENT, item)).length;
  if (emollients >= 2 && emollients >= humectants) {
    return {
      role: `유분 보습 ${thing}`,
      tip: "건조한 날 마지막 단계에 바르기 좋아요. 번들거리는 날은 적게 바르세요.",
    };
  }
  if (humectants >= 2) {
    return { role: `수분 ${thing}`, tip: "건조한 날 수분 단계에 쓰기 좋아요." };
  }
  return { role: null, tip: null };
}

/** 물을 뺀 앞쪽 성분. 제품의 대부분을 차지한다. */
export function frontIngredients(ingredients: string[]): string[] {
  return ingredients.filter((item) => !/^(정제수|물|water|aqua)/i.test(item)).slice(0, 6);
}

export function matches(pattern: RegExp, ingredient: string): boolean {
  return pattern.test(ingredient) || pattern.test(ingredient.replace(/\s/g, ""));
}

/** 마지막 글자의 받침 유무. 한글이 아니면 null */
function hasFinalConsonant(word: string): boolean | null {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code >= 0 && code < 11172) return code % 28 !== 0;
  // PDRN(엔), AHA(에이), 비타민C(씨)
  if (/[lmnr]$/i.test(word)) return true;
  if (/[a-z]$/i.test(word)) return false;
  return null;
}

export function subjectParticle(word: string): string {
  return hasFinalConsonant(word) ? "이" : "가";
}

export function objectParticle(word: string): string {
  return hasFinalConsonant(word) ? "을" : "를";
}
