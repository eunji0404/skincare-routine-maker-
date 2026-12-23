import type { ActiveSetting, Time, Use } from "./actives.ts";
import type { DailyLog, Morning, Symptom } from "./daily-log.ts";
import { addDays } from "./date.ts";
import type { Look } from "./look.ts";
import type { Product } from "./product.ts";
import type { Evidence, Run } from "./research.ts";
import type { SkinState } from "./skin-states.ts";

/**
 * 발표와 구경용으로 지어낸 화장대와 2주 기록. 실제 제품이나 실제로 쓴 기록이 아니다.
 *
 * 날짜는 모두 오늘을 기준으로 계산하므로 언제 열어도 "어제 AHA를 쓴 날"이다.
 */

const look = (
  shape: Look["shape"],
  build: Look["build"],
  material: Look["material"],
  body: string,
  cap: string,
  ink: string,
  text: string,
  label: string | null = null,
): Look => ({ shape, build, material, body, cap, label, ink, text });

const feel = (viscosity: number, moisture: number, weight: number) => ({
  viscosity,
  moisture,
  weight,
});

/** 기록에서 제품을 짧게 부르는 이름과 제품의 내용 */
const PRODUCTS = {
  오일: {
    name: "예시 클렌징 오일",
    category: "클렌징",
    cleanser_type: "오일",
    ingredients: ["해바라기씨오일", "카프릴릭/카프릭트라이글리세라이드", "토코페롤"],
    look: look("pump", "normal", "clear", "#f1dca4", "#f6f1e6", "#8a6a2c", "OIL"),
  },
  폼: {
    name: "예시 약산성 폼",
    category: "클렌징",
    cleanser_type: "폼",
    ingredients: ["정제수", "글리세린", "소듐코코일글리시네이트", "판테놀"],
    look: look("tube", "normal", "opaque", "#dbe7ee", "#ffffff", "#4c6f86", "FOAM"),
  },
  물토너: {
    name: "예시 물토너",
    category: "토너",
    ingredients: ["정제수", "부틸렌글라이콜", "글리세린", "판테놀", "알란토인"],
    ...feel(1, 3, 1),
    look: look("bottle", "wide", "tinted", "#93c0e4", "#5a9bd8", "#ffffff", "AQUA", "#dcebf7"),
  },
  쫀쫀토너: {
    name: "예시 쫀쫀 쌀토너",
    category: "토너",
    ingredients: ["정제수", "글리세린", "쌀추출물", "베타인", "소듐하이알루로네이트"],
    ...feel(5, 5, 3),
    look: look("bottle", "slim", "opaque", "#f4eee2", "#d9c7a4", "#7a5b2e", "RICE"),
  },
  아하: {
    name: "예시 AHA 토너",
    category: "토너",
    ingredients: ["정제수", "글라이콜릭애씨드", "부틸렌글라이콜", "알란토인"],
    actives: ["AHA"],
    ...feel(1, 2, 1),
    look: look("bottle", "normal", "clear", "#d3e6cf", "#6fae8b", "#3f8a55", "AHA"),
  },
  피디알엔: {
    name: "예시 PDRN 세럼",
    category: "세럼",
    ingredients: ["정제수", "글리세린", "부틸렌글라이콜", "소듐하이알루로네이트", "소듐디엔에이"],
    concepts: [{ name: "PDRN", amount: "100ppm", per_extract: false, url: null }],
    ...feel(2, 4, 2),
    estimated: true,
    look: look("dropper", "wide", "tinted", "#d98a94", "#f6f2f0", "#ffffff", "PDRN"),
  },
  비타민: {
    name: "예시 비타민C 세럼",
    category: "세럼",
    ingredients: ["정제수", "아스코빅애씨드", "프로판다이올", "토코페롤"],
    actives: ["비타민C"],
    ...feel(2, 2, 1),
    look: look("dropper", "slim", "tinted", "#a8541a", "#2b2728", "#8a4a1c", "VITA C", "#fbf1e2"),
  },
  지난앰플: {
    name: "예시 히알루론 앰플",
    category: "세럼",
    ingredients: ["정제수", "글리세린", "소듐하이알루로네이트"],
    ...feel(3, 4, 2),
    /** 오늘부터 며칠 뒤가 유통기한인지 */
    expiresIn: -20,
    look: look("dropper", "slim", "clear", "#d5e8f2", "#eef3f5", "#4c7f99", "HA"),
  },
  레티놀: {
    name: "예시 레티놀 크림",
    category: "크림",
    ingredients: ["정제수", "스쿠알란", "글리세린", "레티놀"],
    actives: ["레티노이드"],
    ...feel(3, 3, 3),
    look: look("pump", "slim", "opaque", "#e8c9a0", "#c9a86a", "#6a4a1c", "RETINOL"),
  },
  젤크림: {
    name: "예시 젤크림",
    category: "크림",
    ingredients: ["정제수", "글리세린", "다이메티콘", "판테놀"],
    ...feel(2, 3, 1),
    look: look("jar", "normal", "tinted", "#cfe6ea", "#f4f7f7", "#3d7480", "GEL"),
  },
  장벽크림: {
    name: "예시 장벽 크림",
    category: "크림",
    ingredients: ["정제수", "글리세린", "스쿠알란", "시어버터", "세라마이드엔피"],
    ...feel(4, 5, 5),
    expiresIn: 18,
    look: look("jar", "normal", "opaque", "#f3cfd3", "#fbf3ef", "#8c4459", "CREAM"),
  },
  선크림: {
    name: "예시 선크림",
    category: "선크림",
    ingredients: ["정제수", "징크옥사이드", "글리세린"],
    ...feel(3, 3, 2),
    look: look("tube", "slim", "opaque", "#f7dc8e", "#ffffff", "#8a6414", "SUN"),
  },
} satisfies Record<
  string,
  Partial<Product> & Pick<Product, "name" | "category"> & { expiresIn?: number }
>;
type Key = keyof typeof PRODUCTS;

/** 며칠 전 저녁에 무엇을 발랐고, 다음 날 아침 피부가 어땠는지. 어제부터 거꾸로 적는다. */
const NIGHTS: {
  states: SkinState[];
  night: Key[];
  next: Morning | null;
  symptoms?: Symptom[];
}[] = [
  // 오늘 아침 피부는 화면에서 직접 남겨 보게 비워 둔다
  { states: ["괜찮음"], night: ["폼", "아하", "젤크림"], next: null },
  { states: ["건조"], night: ["폼", "쫀쫀토너", "장벽크림"], next: "good" },
  { states: ["건조"], night: ["오일", "폼", "쫀쫀토너", "피디알엔", "장벽크림"], next: "good" },
  { states: ["번들거림"], night: ["폼", "물토너", "레티놀"], next: "normal" },
  { states: ["번들거림"], night: ["폼", "물토너", "피디알엔", "젤크림"], next: "good" },
  { states: ["건조"], night: ["오일", "쫀쫀토너", "장벽크림"], next: "good" },
  { states: ["트러블"], night: ["폼", "아하", "젤크림"], next: "normal" },
  {
    states: ["번들거림"],
    night: ["오일", "폼", "물토너", "피디알엔", "젤크림"],
    next: "bad",
    symptoms: ["뾰루지"],
  },
  { states: ["건조", "번들거림"], night: ["폼", "쫀쫀토너", "젤크림"], next: "normal" },
  { states: ["건조"], night: ["폼", "물토너", "레티놀"], next: "bad", symptoms: ["당김", "붉음"] },
  { states: ["건조"], night: ["폼", "쫀쫀토너", "피디알엔", "장벽크림"], next: "good" },
  { states: ["예민"], night: ["오일", "쫀쫀토너", "장벽크림"], next: "normal" },
  { states: ["괜찮음"], night: ["폼", "아하", "젤크림"], next: "bad", symptoms: ["따가움"] },
  { states: ["번들거림"], night: ["폼", "물토너", "젤크림"], next: "good" },
];

/**
 * 예시 제품에 든 성분의 논문 근거. 제품은 지어낸 것이지만 논문은 PubMed에 있는
 * 실제 논문이고, 요약은 초록을 읽고 직접 적었다 (2026-12-23 확인).
 */
const EVIDENCE: Omit<Evidence, "searched_at">[] = [
  {
    ingredient: "글리세린",
    aliases: ["Glycerin", "Glycerol", "글리세롤"],
    queries: ["glycerin cream skin hydration"],
    papers: [
      {
        pmid: "18498456",
        title: "The influence of a cream containing 20% glycerin and its vehicle on skin barrier properties.",
        journal: "International journal of cosmetic science",
        year: "2001",
        summary: "글리세린 20% 크림을 열흘 바르자 피부 수분은 늘었지만, 장벽에는 차이가 없었어요.",
        quote:
          "Ten days treatment of normal skin with 20% glycerin significantly increased skin corneometer values, indicating an increased hydration.",
        study: "human",
        participants: 17,
        topic: "보습",
      },
    ],
  },
  {
    ingredient: "판테놀",
    aliases: ["Panthenol", "D-Panthenol", "디-판테놀"],
    queries: ["panthenol topical transepidermal water loss"],
    papers: [
      {
        pmid: "21982351",
        title: "Skin moisturizing effects of panthenol-based formulations.",
        journal: "Journal of cosmetic science",
        year: "2011",
        summary: "판테놀을 1% 이상 넣은 제품을 30일 바르자 피부에서 날아가는 수분이 줄었어요.",
        quote:
          "Panthenol-containing formulations (1.0% and 5.0%) produced significant decreases in TEWL after 30-day applications.",
        study: "human",
        participants: null,
        topic: "장벽",
      },
    ],
  },
  {
    ingredient: "소듐하이알루로네이트",
    aliases: ["Sodium Hyaluronate", "Hyaluronic Acid", "히알루론산"],
    queries: ["hyaluronic acid topical skin hydration"],
    papers: [
      {
        pmid: "28860834",
        title:
          "The 24-hour skin hydration and barrier function effects of a hyaluronic 1%, glycerin 5%, and Centella asiatica stem cells extract moisturizing fluid: an intra-subject, randomized, assessor-blinded study.",
        journal: "Clinical, cosmetic and investigational dermatology",
        year: "2017",
        summary: "히알루론산을 글리세린, 병풀과 섞은 제품을 한 번 바르자 24시간 뒤에도 수분이 더 많았어요.",
        quote:
          "A single application of JCS significantly improves skin hydration for up to 24 hours at the same time as improving skin barrier function.",
        study: "human",
        participants: null,
        topic: "보습",
      },
    ],
  },
  {
    ingredient: "세라마이드엔피",
    aliases: ["Ceramide NP", "세라마이드"],
    queries: ["ceramide moisturizing cream dry skin randomized"],
    papers: [
      {
        pmid: "32272513",
        title: "The Effect of a Ceramide-Containing Product on Stratum Corneum Lipid Levels in Dry Legs.",
        journal: "Journal of drugs in dermatology : JDD",
        year: "2020",
        summary: "세라마이드가 든 크림을 건조한 다리에 4주 바르자 각질층의 세라마이드와 지방이 늘었어요.",
        quote:
          "Additionally, ceramide, cholesterol and free fatty acid levels in the SC significantly increased after 4 weeks of moisturizer application.",
        study: "human",
        participants: null,
        topic: "장벽",
      },
    ],
  },
];

export type ExampleData = {
  products: Product[];
  product_uses: Use[];
  active_settings: ActiveSetting[];
  daily_logs: DailyLog[];
  ingredient_evidence: Evidence[];
  /** 예시에서는 조사한 척하지 않는다. 직접 찾으면 쌓인다. */
  agent_runs: Run[];
};

export function exampleData(today: string): ExampleData {
  const keys = Object.keys(PRODUCTS) as Key[];
  const idOf = (key: Key) =>
    `00000000-0000-4000-8000-${String(keys.indexOf(key) + 1).padStart(12, "0")}`;

  const products = keys.map((key): Product => {
    const { expiresIn, ...more }: Partial<Product> &
      Pick<Product, "name" | "category"> & { expiresIn?: number } = PRODUCTS[key];
    return {
      brand: "예시",
      cleanser_type: null,
      ingredients: [],
      actives: [],
      viscosity: null,
      moisture: null,
      weight: null,
      estimated: false,
      source_urls: [],
      concepts: [],
      look: null,
      image_urls: [],
      created_at: `${addDays(today, -30)}T00:00:00Z`,
      expires_on: expiresIn === undefined ? null : addDays(today, expiresIn),
      ...more,
      id: idOf(key),
    };
  });

  const product_uses: Use[] = [];
  const record = (date: string, time: Time, used: Key[]) =>
    used.forEach((key) => {
      const { id, name, actives } = products[keys.indexOf(key)];
      product_uses.push({
        id: `${date}-${time}-${id}`,
        date,
        time,
        product_id: id,
        product_name: name,
        actives,
      });
    });
  const mornings = new Map<string, Pick<DailyLog, "morning" | "symptoms">>();
  const states = new Map<string, SkinState[]>();
  // 오래된 날부터 적는다
  NIGHTS.map((entry, i) => ({ ...entry, date: addDays(today, -1 - i), ago: i + 1 }))
    .reverse()
    .forEach(({ states: chosen, night, next, symptoms = [], date, ago }) => {
      record(date, "am", [
        "물토너",
        ...(ago % 2 === 0 ? (["비타민"] as const) : []),
        "젤크림",
        "선크림",
      ]);
      record(date, "pm", night);
      states.set(date, chosen);
      if (next) mornings.set(addDays(date, 1), { morning: next, symptoms });
    });

  return {
    products,
    product_uses,
    active_settings: [
      { active_name: "레티노이드", min_interval_days: 3, note: "예시로 정한 간격" },
      { active_name: "AHA", min_interval_days: 3, note: "예시로 정한 간격" },
      { active_name: "비타민C", min_interval_days: 2, note: "예시로 정한 간격" },
    ],
    daily_logs: [...new Set([...states.keys(), ...mornings.keys()])].map((date) => ({
      date,
      skin_states: states.get(date) ?? [],
      ...(mornings.get(date) ?? { morning: null, symptoms: [] }),
    })),
    ingredient_evidence: EVIDENCE.map((item) => ({ ...item, searched_at: "2026-12-23" })),
    agent_runs: [],
  };
}
