import { z } from "zod";
import { CATEGORIES, CLEANSER_TYPES, type Category, type FoundProduct } from "./product.ts";
import type { SkinState } from "./skin-states.ts";
import { isMedicine } from "./understand.ts";

/**
 * 조사 Agent의 규칙. 무엇을 내야 하는지(출력), 언제 끝나는지, 얼마나 쓸 수 있는지,
 * 언제 사람에게 넘기는지를 정하고 AI가 낸 답을 검사한다.
 * AI를 부르는 반복은 lib/research-agent.ts, 도구는 lib/research-tools.ts 에 있다.
 */

/**
 * 조사는 두 가지다. 앱에서는 제품만 빠르게 찾는다. 논문은 성분 데이터베이스에
 * 성분을 더할 때만 찾는다 (scripts/add-ingredient.ts).
 */
export type Task = "product" | "papers";

/** 예산 상한. 하나라도 넘으면 더 찾지 않고 지금까지 찾은 것으로 끝낸다. */
export const LIMITS = {
  product: {
    /** AI를 부르는 횟수 */
    turns: 5,
    /** 웹 검색. 한 번에 Tavily 1크레딧 */
    searches: 3,
    /** 페이지 읽기 */
    reads: 3,
    /** 논문 검색 */
    papers: 0,
    tokens: 150_000,
    seconds: 40,
  },
  papers: { turns: 8, searches: 0, reads: 0, papers: 6, tokens: 150_000, seconds: 80 },
} as const satisfies Record<Task, Used>;
/** 새 자료를 하나도 못 찾은 차례가 이만큼 이어지면 진전이 없다고 본다 */
export const STALL_TURNS = 3;
/** 점검에서 이만큼 돌려보냈는데도 부족하면 지금까지 찾은 것으로 끝낸다 */
export const MAX_REJECTIONS = 3;
/** 논문을 못 찾았다고 하려면 검색어를 이만큼은 바꿔 봐야 한다 */
const MIN_PAPER_QUERIES = 2;

/** 논문이 다루는 것. 루틴에서 오늘 피부 상태와 이어 준다. */
export const TOPICS = ["보습", "장벽", "진정", "유분", "기타"] as const;
export type Topic = (typeof TOPICS)[number];
export const TOPICS_FOR: Record<SkinState, Topic[]> = {
  건조: ["보습", "장벽"],
  번들거림: ["유분"],
  예민: ["장벽", "진정"],
  트러블: ["유분", "진정"],
  괜찮음: ["보습", "장벽"],
};

export const STUDIES = [
  { key: "human", label: "사람 대상 연구" },
  { key: "review", label: "여러 연구를 정리한 글" },
  { key: "lab", label: "사람이 아닌 실험실 연구" },
] as const;
export type Study = (typeof STUDIES)[number]["key"];

/** 논문 검색 사이트에서 받은 그대로의 정보 */
export type Paper = {
  pmid: string;
  title: string;
  journal: string;
  year: string;
  abstract: string;
  review: boolean;
};

/** 저장해 두고 화면에 보여 주는 논문 근거 */
export type PaperNote = Omit<Paper, "abstract" | "review"> & {
  /** AI가 쉬운 말로 줄인 한 문장 */
  summary: string;
  /** 요약의 근거가 된 초록 속 문장. 초록에 실제로 있는지 코드가 확인했다. */
  quote: string;
  study: Study;
  participants: number | null;
  topic: Topic;
};

/** 성분 하나의 설명과 논문. 모아 둔 것은 lib/ingredients.json 에 있다. */
export type Evidence = {
  ingredient: string;
  /** 성분표에 적히는 다른 이름 */
  aliases: string[];
  /** 무엇인지 한 문장 */
  about: string;
  papers: PaperNote[];
};

export type Step = {
  kind: "photo" | "search" | "read" | "papers" | "check" | "end";
  /** 무엇을 했는지 */
  text: string;
  /** AI가 적은, 이 행동을 고른 이유 */
  why?: string;
  /** 무엇을 얻었는지 */
  result?: string;
  /** 읽은 페이지 */
  url?: string;
  /** 시작하고 몇 초 뒤인지 */
  at: number;
};

export type Outcome =
  /** 점검을 모두 통과했다 */
  | "done"
  /** 예산을 다 썼다 */
  | "budget"
  /** 새로 찾는 것이 없어 멈췄다 */
  | "stalled"
  /** 점검에서 여러 번 돌려보냈는데도 부족했다 */
  | "rejected"
  /** 오류로 멈췄다 */
  | "failed";

/** 조사 한 번의 기록 */
export type Run = {
  id: string;
  started_at: string;
  product: string;
  outcome: Outcome;
  steps: Step[];
  /** 사람이 확인해야 하는 것 */
  handover: string[];
  used: { turns: number; searches: number; reads: number; papers: number; tokens: number; seconds: number };
  model: string;
};

/** 제품을 찾는 동안 서버가 화면에 한 줄씩 보내는 것 */
export type SearchEvent =
  | { type: "step"; step: Step }
  | { type: "done"; product: FoundProduct; run: Run }
  | { type: "error"; error: string };

/* ---------- AI가 내는 보고서 ---------- */

const score = z.number().int().min(1).max(5).nullable();

export const ReportSchema = z.object({
  found: z.boolean().describe("같은 제품이라고 확신할 수 있는 페이지를 찾았으면 true"),
  candidates: z
    .array(z.string())
    .describe(
      "이 제품이 아닐 때 사용자가 고를 수 있게, 검색 결과에 나온 비슷한 제품의 브랜드와 이름. 최대 3개. 찾은 제품은 넣지 않는다",
    ),
  name: z.string().nullable().describe("브랜드를 뺀 제품 이름"),
  brand: z.string().nullable(),
  category: z.enum(CATEGORIES).nullable(),
  cleanser_type: z.enum(CLEANSER_TYPES).nullable().describe("클렌징일 때만"),
  ingredients: z.array(z.string()).describe("읽은 페이지에 적힌 전성분을 적힌 글자와 순서 그대로"),
  ingredients_url: z.string().nullable().describe("전성분을 옮긴 페이지 주소"),
  other_list_url: z
    .string()
    .nullable()
    .describe("같은 이름의 제품인데 전성분이 뚜렷이 다른 페이지 주소. 리뉴얼 전후일 수 있다. 없으면 null"),
  viscosity: score.describe("점성. 1 물 같음, 5 쫀쫀함"),
  moisture: score.describe("보습감. 1 산뜻함, 5 촉촉함"),
  weight: score.describe("무게감. 1 가벼움, 5 무거움"),
  texture_from_reviews: z
    .boolean()
    .describe("세 점수가 페이지의 사용감 설명이나 후기에 근거하면 true, 짐작이면 false"),
  texture_urls: z.array(z.string()),
  concepts: z
    .array(
      z.object({
        name: z.string().describe("성분 이름만. 예: PDRN"),
        amount: z.string().nullable().describe('페이지에 적힌 함량 그대로. 예: "2,000ppm". 없으면 null'),
        per_extract: z.boolean().describe("성분 자체가 아니라 추출물이나 원료 기준 수치면 true"),
        url: z.string().nullable().describe("함량이 적힌 페이지 주소"),
      }),
    )
    .describe("이름과 광고에서 앞세우는 성분, 최대 3개"),
  product_urls: z.array(z.string()).describe("이 제품 하나만 다루는 페이지 주소, 최대 3개"),
  evidence: z
    .array(
      z.object({
        ingredient: z.string().describe("search_papers에 넣은 것과 같은 성분 이름"),
        aliases: z.array(z.string()).describe("성분표에 적히는 한글과 영어 이름"),
        about: z.string().describe("이 성분이 무엇인지 쉬운 한국어 존댓말(~예요) 한 문장, 40자 안쪽"),
        papers: z
          .array(
            z.object({
              pmid: z.string(),
              summary: z.string().describe("결과를 쉬운 한국어 존댓말(~했어요) 한 문장으로, 80자 안쪽"),
              quote: z.string().describe("요약의 근거인 초록 속 영어 문장을 한 글자도 바꾸지 않고"),
              study: z.enum(STUDIES.map(({ key }) => key)),
              participants: z.number().int().nullable().describe("초록에 적힌 참가자 수. 없으면 null"),
              topic: z.enum(TOPICS),
            }),
          )
          .describe("최대 2편. 맞는 논문이 없으면 빈 배열"),
      }),
    )
    .describe("이번에 논문을 찾아본 성분, 최대 3개"),
  why_stop: z.string().describe("왜 여기서 조사를 끝내는지 한국어 한 문장"),
});
export type Report = z.infer<typeof ReportSchema>;
/** 조사마다 AI가 채우는 칸 */
export const REPORT_FOR = {
  product: ReportSchema.omit({ evidence: true }),
  papers: ReportSchema.pick({ evidence: true, why_stop: true }),
} as const;

/** 조사하는 동안 실제로 본 것. 보고서를 이것과 대조한다. */
export type Seen = {
  /** 검색 결과에 나온 주소 */
  urls: Set<string>;
  /** 읽은 페이지의 글 */
  pages: Map<string, string>;
  papers: Map<string, Paper>;
  /** 성분마다 써 본 논문 검색어 */
  paperQueries: Map<string, Set<string>>;
  /** 한도나 키 때문에 웹을 쓰지 못했으면 그 까닭 */
  blocked: string | null;
};

export function newSeen(): Seen {
  return {
    urls: new Set(),
    pages: new Map(),
    papers: new Map(),
    paperQueries: new Map(),
    blocked: null,
  };
}

/** 띄어쓰기, 대소문자, 문장부호가 달라도 같은 글인지 비교할 때 쓴다 */
export function plain(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/**
 * 성분 이름을 비교할 때 쓴다. 괄호 속 함량과 풀이는 빼고, 예전 표기(디메치콘,
 * 에칠헥실글리세린)와 지금 표준 이름(다이메티콘, 에틸헥실글리세린)을 같게 본다.
 */
export function nameKey(name: string): string {
  const bare = plain(name.replace(/\([^()]*\)|\[[^\]]*\]/g, " "));
  return (bare || plain(name))
    .replace(/메칠/g, "메틸")
    .replace(/에칠/g, "에틸")
    .replace(/메치콘/g, "메티콘")
    .replace(/디/g, "다이")
    .replace(/트리/g, "트라이")
    .replace(/소다이움/g, "소듐")
    .replace(/([옥록])세인/g, "$1산")
    .replace(/([코로노토])오스/g, "$1스");
}

/** 전성분이 읽은 페이지에 이 비율보다 적게 있으면 옮겨 적은 것으로 보지 않는다 */
const MIN_MATCH = 0.7;
/** 요약에 쓰면 안 되는 말. 화장품을 약처럼 보이게 하거나 단정한다. */
const FORBIDDEN = /치료|완치|안전|진단|보장|확실/;
const SCORES = ["viscosity", "moisture", "weight"] as const;

export type Checked = {
  /** 확인되지 않은 내용을 걷어 낸 보고서 */
  report: Omit<Report, "evidence"> & { evidence: Evidence[] };
  /** 아직 부족한 점. 비어 있으면 성공이다. AI에게 그대로 돌려보낸다. */
  problems: string[];
  /** 약이면 논문을 붙이지 않고 사용자에게 넘긴다 */
  medicine: boolean;
  /** 같은 이름으로 다른 성분표가 있다. 리뉴얼 전후일 수 있어 사용자가 뒷면과 비교해야 한다. */
  twoLists: boolean;
};

/** 이름만 보고 제품 종류를 알 수 있는 말 */
const KINDS: [RegExp, string][] = [
  [/클렌|폼|워시|cleans|foam|wash/i, "클렌징"],
  [/선\s?(크림|스틱|세럼|스크린|젤)|sun/i, "선크림"],
  [/토너|스킨|패드|toner|tonique|pad/i, "토너"],
  [/세럼|앰플|에센스|serum|ampoule|essence/i, "세럼"],
  [/로션|에멀[전젼]|lotion|emulsion/i, "로션"],
  [/크림|밤|연고|cream|balm/i, "크림"],
  [/마스크|팩|mask|pack/i, "팩"],
  [/오일|미스트|겔|젤|oil|mist|gel/i, "그 밖"],
];
const kindOf = (name: string) => KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? null;

/** 이름으로 짐작한 제품 종류. "스킨1004 앰플"처럼 브랜드에 든 말보다 뒤에 적힌 말을 믿는다. */
export function categoryOf(name: string): Category | null {
  const whole = kindOf(name);
  const kind =
    whole === "클렌징" || whole === "선크림"
      ? whole
      : name.split(/\s+/).reverse().map(kindOf).find((kind) => kind !== null);
  return CATEGORIES.find((category) => category === kind) ?? null;
}

/** 적은 이름에 종류가 없는데 찾은 제품의 종류가 갈리면, 하나로 정할 수 없다 */
export function isAmbiguous(name: string, products: string[]): boolean {
  if (kindOf(name)) return false;
  return new Set(products.map(kindOf).filter(Boolean)).size > 1;
}

/**
 * AI가 낸 보고서를 실제로 본 자료와 대조한다. 본 적 없는 주소, 페이지에 없는
 * 성분과 함량, 초록에 없는 문장은 버리고 무엇이 부족한지 적는다.
 */
export function checkReport(
  report: Report,
  seen: Seen,
  given: {
    task: Task;
    /** 사용자가 적거나 사진에서 읽은 이름 */
    name: string;
    /** 사진에서 전성분을 끝까지 읽었으면 그 성분 */
    ingredients: string[];
    /** 전에 논문을 찾아 둔 성분 */
    known: Evidence[];
    /** 사진에서 제품 종류를 알아봤으면 이름에 종류가 없어도 된다 */
    kindKnown?: boolean;
  },
): Checked {
  const fullName = [report.brand, report.name].filter(Boolean).join(" ");
  if (
    report.found &&
    !given.kindKnown &&
    given.ingredients.length === 0 &&
    isAmbiguous(given.name, [fullName, ...report.candidates])
  ) {
    // AI가 하나를 골랐어도 사용자에게 되묻는다. 고른 제품은 첫 후보로 남긴다.
    report = { ...report, found: false, name: null, ingredients: [], candidates: [fullName, ...report.candidates] };
  }
  const problems: string[] = [];
  const read = (url: string | null) => (url === null ? undefined : seen.pages.get(url));
  const looked = (url: string) => seen.urls.has(url) || seen.pages.has(url);

  // 1. 제품과 전성분
  let ingredients: string[] = [];
  if (!report.found) {
    if (report.candidates.length === 0 && seen.urls.size === 0 && !seen.blocked) {
      problems.push("웹 검색 결과가 하나도 없어요. 검색어를 바꿔서 다시 찾아보세요.");
    }
  } else if (given.ingredients.length === 0) {
    const page = read(report.ingredients_url);
    if (report.ingredients.length === 0) {
      problems.push("전성분이 비어 있어요. 전성분이 적힌 다른 페이지를 찾아보세요.");
    } else if (page === undefined) {
      problems.push("ingredients_url은 글을 읽은 페이지여야 해요. 전성분이 적힌 페이지를 읽으세요.");
    } else {
      const text = plain(page);
      const matched = report.ingredients.filter((item) => plain(item) && text.includes(plain(item)));
      if (matched.length / report.ingredients.length >= MIN_MATCH) ingredients = matched;
      else problems.push("적은 전성분이 그 페이지에 없어요. 페이지에 적힌 글자 그대로 옮기세요.");
    }
  }

  const otherPage = read(report.other_list_url);
  const twoLists =
    ingredients.length > 0 &&
    report.other_list_url !== report.ingredients_url &&
    otherPage !== undefined &&
    plain(otherPage).includes(plain(report.name ?? "")) &&
    ingredients.filter((item) => plain(otherPage).includes(plain(item))).length / ingredients.length < MIN_MATCH;

  // 2. 함량과 발림감
  const concepts = report.concepts.slice(0, 3).map((concept) => {
    const page = read(concept.url);
    const confirmed =
      concept.amount !== null && page !== undefined && plain(page).includes(plain(concept.amount));
    return confirmed ? concept : { ...concept, amount: null, per_extract: false, url: null };
  });
  const textureUrls = report.texture_urls.filter(looked);

  // 3. 논문. 약은 설명서와 처방이 기준이라 논문을 붙이지 않는다.
  const all = given.ingredients.length > 0 ? given.ingredients : ingredients;
  const medicine = isMedicine({ name: `${given.name} ${report.name ?? ""}`, ingredients: all });
  const evidence = (medicine ? [] : report.evidence.slice(0, 3)).flatMap((item) => {
    const queries = [...(seen.paperQueries.get(plain(item.ingredient)) ?? [])];
    if (queries.length === 0) {
      problems.push(`${item.ingredient}: 논문을 찾아본 적이 없어요. search_papers로 찾으세요.`);
      return [];
    }
    // 성분표에 있는 이름이라야 나중에 제품과 이어진다
    if (all.length > 0 && evidenceFor(all, [item]).length === 0) {
      problems.push(`${item.ingredient}: 성분표에 있는 이름이 아니에요. aliases에 성분표의 이름을 그대로 넣거나, 성분표에 없는 성분이면 빼세요.`);
      return [];
    }
    const papers = item.papers.slice(0, 2).flatMap((note): PaperNote[] => {
      const paper = seen.papers.get(note.pmid);
      if (!paper) {
        problems.push(`${item.ingredient}: PMID ${note.pmid}는 검색 결과에 없던 논문이에요.`);
        return [];
      }
      const quote = plain(note.quote);
      if (quote.length < 20 || !plain(paper.abstract).includes(quote)) {
        problems.push(`${item.ingredient}: PMID ${note.pmid}의 quote가 초록에 없어요. 초록 문장을 그대로 옮기세요.`);
        return [];
      }
      if (FORBIDDEN.test(note.summary) || note.summary.length > 150) {
        problems.push(`${item.ingredient}: summary는 짧게, 치료나 안전을 약속하는 말 없이 다시 쓰세요.`);
        return [];
      }
      const { pmid, title, journal, year } = paper;
      return [
        {
          pmid,
          title,
          journal,
          year,
          summary: note.summary.trim(),
          quote: note.quote.trim(),
          study: paper.review ? "review" : note.study,
          participants: countIn(paper.abstract, note.participants),
          topic: note.topic,
        },
      ];
    });
    if (papers.length === 0 && item.papers.length === 0 && queries.length < MIN_PAPER_QUERIES) {
      problems.push(`${item.ingredient}: 맞는 논문이 없다면 검색어를 바꿔 한 번 더 찾아보세요.`);
    }
    return [
      {
        ingredient: item.ingredient.trim(),
        aliases: [...new Set(item.aliases.map((alias) => alias.trim()).filter(Boolean))].slice(0, 8),
        about: FORBIDDEN.test(item.about) ? "" : item.about.trim(),
        papers,
      },
    ];
  });

  if (given.task === "papers" && !medicine && all.length > 0 && evidence.length === 0 && evidenceFor(all, given.known).length === 0) {
    problems.push("논문을 찾아본 성분이 없어요. 성분표의 주요 성분 1~3개를 search_papers로 찾아보세요.");
  }

  return {
    report: {
      ...report,
      candidates: report.candidates
        .filter((name) => !report.name || !plain(name).endsWith(plain(report.name)))
        .slice(0, 3),
      ingredients,
      ingredients_url: ingredients.length > 0 ? report.ingredients_url : null,
      concepts,
      texture_urls: textureUrls,
      texture_from_reviews: report.texture_from_reviews && textureUrls.length > 0,
      product_urls: report.product_urls.filter(looked).slice(0, 3),
      evidence,
    },
    problems: [...new Set(problems)],
    medicine,
    twoLists,
  };
}

/** 참가자 수는 초록에 그 숫자가 있을 때만 믿는다 */
function countIn(abstract: string, count: number | null): number | null {
  if (count === null || count < 1) return null;
  const numbers: string[] = abstract.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(\.\d+)?/g) ?? [];
  return numbers.includes(String(count)) ? count : null;
}

/** 이 성분표에 들어 있는 성분의 논문 근거 */
export function evidenceFor<T extends Pick<Evidence, "ingredient" | "aliases">>(
  ingredients: string[],
  evidence: T[],
): T[] {
  const list = new Set(ingredients.map(nameKey));
  return evidence.filter(({ ingredient, aliases }) =>
    [ingredient, ...aliases].some((name) => list.has(nameKey(name))),
  );
}

export type LinkedPaper = { product: string; ingredient: string; paper: PaperNote };

/**
 * 고른 제품에 든 성분의 논문 중 오늘 피부 상태와 이어지는 것을 고른다.
 * 이유 옆에 붙이기만 한다. 논문이 있든 없든 제품 선택과 쉬는 날은 바뀌지 않는다.
 */
export function papersFor(
  products: { name: string; ingredients: string[] }[],
  evidence: Evidence[],
  states: SkinState[],
  max = 3,
): LinkedPaper[] {
  const topics = new Set(states.flatMap((state) => TOPICS_FOR[state]));
  const linked = products.flatMap(({ name, ingredients }) =>
    evidenceFor(ingredients, evidence).flatMap(({ ingredient, papers }) =>
      papers
        .filter(({ topic }) => topics.has(topic))
        .map((paper) => ({ product: name, ingredient, paper })),
    ),
  );
  // 사람 대상 연구를 먼저, 같은 논문과 같은 성분은 한 번만
  const rank = (study: Study) => STUDIES.findIndex(({ key }) => key === study);
  const seen = new Set<string>();
  return linked
    .sort((a, b) => rank(a.paper.study) - rank(b.paper.study))
    .filter(({ ingredient, paper }) => {
      if (seen.has(paper.pmid) || seen.has(ingredient)) return false;
      seen.add(paper.pmid).add(ingredient);
      return true;
    })
    .slice(0, max);
}

export type Used = Run["used"];

/** 어느 예산을 넘었는지. 남아 있으면 null */
export function overBudget(used: Used, limits: Used): string | null {
  // 마지막 한 번은 보고서를 쓰는 데 남겨 둔다
  if (used.turns >= limits.turns - 1) return `AI 호출 ${limits.turns}번`;
  if (used.tokens >= limits.tokens) return `토큰 ${limits.tokens.toLocaleString("ko-KR")}개`;
  if (used.seconds >= limits.seconds) return `${limits.seconds}초`;
  return null;
}

/** 사람에게 넘겨야 하는 것을 쉬운 말로 적는다 */
export function handoverOf(
  { report, problems, medicine, twoLists }: Checked,
  outcome: Outcome,
  hasPhotoIngredients: boolean,
  blocked: string | null,
): string[] {
  const list: string[] = [];
  if (hasPhotoIngredients && (report.found || report.candidates.length === 0)) {
    // 성분을 이미 사진에서 읽었으니 웹에서 못 찾아도 등록할 수 있다
    if (blocked && !report.found) list.push(`${blocked} 사진에서 읽은 내용으로 채웠어요.`);
  } else if (blocked && report.ingredients.length === 0) {
    list.push(`${blocked} 잠시 뒤 다시 찾거나 직접 적어 주세요.`);
  } else if (!report.found) {
    list.push(
      report.candidates.length > 0
        ? "이름이 비슷한 제품이 여러 개예요. 어느 제품인지 골라 주세요."
        : "같은 제품이라고 확신할 페이지를 찾지 못했어요. 이름을 더 자세히 적거나 사진을 올려 주세요.",
    );
  } else if (report.ingredients.length === 0) {
    list.push("믿을 만한 전성분을 찾지 못했어요. 제품 뒷면의 성분표 사진을 올려 주세요.");
  }
  if (twoLists && !hasPhotoIngredients) {
    list.push("같은 이름인데 성분표가 다른 페이지도 있어요. 리뉴얼됐을 수 있으니 제품 뒷면과 비교해 주세요.");
  }
  if (report.found && !report.texture_from_reviews && SCORES.some((key) => report[key] !== null)) {
    list.push("발림감은 AI의 짐작이에요. 써 본 느낌과 다르면 고쳐 주세요.");
  }
  if (medicine) {
    list.push("약으로 보여요. 쓰는 간격은 설명서나 처방대로 직접 적어 주세요.");
  }
  if (outcome === "budget") list.push("정해 둔 만큼 찾아보고 멈췄어요. 빠진 내용이 있을 수 있어요.");
  if (outcome === "stalled" && !blocked) list.push("더 찾아도 새로운 자료가 나오지 않아서 멈췄어요.");
  if (outcome === "rejected" && problems.length > 0) {
    list.push("점검을 통과하지 못한 내용은 빼고 적었어요. 빈 곳을 확인해 주세요.");
  }
  return list;
}
