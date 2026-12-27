import "server-only";

import type { Paper } from "./research";

/**
 * 조사 Agent가 쓰는 도구. 모두 읽기만 한다. 저장하거나 보내는 도구는 없다.
 *
 * - 웹 검색과 페이지 읽기: Tavily (https://docs.tavily.com). 무료 키는 한 달 1,000크레딧.
 *   Gemini의 Google 검색은 무료 등급에서 쓸 수 없어서 따로 붙였다.
 * - 논문 검색: Europe PMC (https://europepmc.org). PubMed 논문을 키 없이 찾는다.
 */

/** 도구가 실패했을 때. 문구를 AI에게 그대로 돌려주면 AI가 다른 방법을 고른다. */
export class ToolError extends Error {}

/** 한도나 키 때문에 웹을 아예 쓸 수 없을 때 */
export class BlockedError extends ToolError {}

export type SearchHit = {
  title: string;
  url: string;
  snippet: string;
  /** 페이지의 글. 못 읽은 페이지면 빈 글이다. */
  text: string;
};

async function tavily<T>(path: string, body: object, signal: AbortSignal): Promise<T> {
  const key = process.env.TAVILY_API_KEY;
  const response = await fetch(`https://api.tavily.com/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // 키가 없으면 체험용으로 부른다. 금방 한도에 걸린다.
      ...(key ? { authorization: `Bearer ${key}` } : { "x-tavily-access-mode": "keyless" }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
  }).catch((error) => {
    signal.throwIfAborted();
    throw new ToolError(`웹에 연결하지 못했어요 (${error.name}).`);
  });
  if (!response.ok) {
    console.warn("Tavily 오류:", response.status, (await response.text()).slice(0, 200));
    if (response.status === 401) throw new BlockedError("웹 검색 키가 맞지 않아요.");
    if ([429, 432, 433].includes(response.status)) {
      throw new BlockedError("웹 검색 한도에 걸렸어요.");
    }
    throw new ToolError(`웹 검색이 실패했어요 (${response.status}).`);
  }
  return response.json();
}

/** 검색하면서 페이지의 글까지 한 번에 받는다. 따로 읽는 것보다 빠르고 크레딧도 덜 든다. */
export async function searchWeb(query: string, signal: AbortSignal): Promise<SearchHit[]> {
  const { results } = await tavily<{
    results: { title: string; url: string; content: string; raw_content: string | null }[];
  }>("search", { query, country: "south korea", max_results: 6, include_raw_content: true }, signal);
  return results
    .filter(({ url }) => /^https?:\/\//.test(url))
    .map(({ title, url, content, raw_content }) => ({
      title,
      url,
      snippet: content.slice(0, 300),
      text: withoutLinks(raw_content ?? "").trim(),
    }));
}

/** [글리세린](https://…) → 글리세린. 성분표의 쉼표와 순서만 남긴다. */
function withoutLinks(markdown: string): string {
  return markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

/** 전성분이 적혀 있을 것 같은 페이지 */
export function mayListIngredients(text: string): boolean {
  return /정제수|전\s*성분|ingredients/i.test(text);
}

/** 페이지의 글 전체. 검색 결과에 나온 주소만 읽게 하는 것은 Agent가 확인한다. */
export async function readPage(url: string, signal: AbortSignal): Promise<string> {
  const { results } = await tavily<{ results: { raw_content: string }[] }>(
    "extract",
    { urls: [url], format: "text" },
    signal,
  );
  const text = results[0]?.raw_content?.trim();
  if (!text) throw new ToolError("이 페이지는 읽을 수 없어요. 다른 페이지를 골라 보세요.");
  return text;
}

const KEYWORD = /정제수|전\s*성분|모든\s*성분|화장품법|ingredients|ppm|발림|제형|사용감/gi;

/** 긴 페이지에서 앞부분과, 성분이나 사용감 이야기가 있는 부분만 추린다 */
export function excerpt(text: string): string {
  if (text.length <= 7000) return text;
  const ranges: [number, number][] = [[0, 1500]];
  for (const { index } of text.matchAll(KEYWORD)) {
    const last = ranges[ranges.length - 1];
    if (index <= last[1]) last[1] = Math.max(last[1], Math.min(index + 1500, last[0] + 5000));
    else ranges.push([Math.max(last[1], index - 150), index + 1500]);
  }
  return ranges
    .map(([from, to]) => text.slice(from, to))
    .join("\n…\n")
    .slice(0, 9_000);
}

type EuropePmcResult = {
  pmid?: string;
  title?: string;
  abstractText?: string;
  pubYear?: string;
  journalInfo?: { journal?: { title?: string } };
  pubTypeList?: { pubType?: string[] };
};

/** 초록이 있는 PubMed 논문을 관련 있는 순서로 찾는다 */
export async function searchPapers(query: string, signal: AbortSignal): Promise<Paper[]> {
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  url.search = new URLSearchParams({
    query: `(${query}) AND SRC:MED AND HAS_ABSTRACT:Y`,
    format: "json",
    resultType: "core",
    pageSize: "5",
  }).toString();
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
  }).catch(() => {
    signal.throwIfAborted();
    return null;
  });
  if (!response?.ok) throw new ToolError("논문 사이트에 연결하지 못했어요.");
  const data: { resultList?: { result?: EuropePmcResult[] } } = await response.json();

  return (data.resultList?.result ?? []).flatMap((item) => {
    const abstract = clean(item.abstractText);
    if (!item.pmid || !item.title || !abstract) return [];
    const types = item.pubTypeList?.pubType ?? [];
    return [
      {
        pmid: item.pmid,
        title: clean(item.title),
        journal: item.journalInfo?.journal?.title ?? "",
        year: item.pubYear ?? "",
        abstract,
        review: types.some((type) => /review|meta-analysis/i.test(type)),
      },
    ];
  });
}

function clean(html = ""): string {
  return html
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replace(/<\/?(h4|p|title)[^>]*>/gi, " ")
    .replace(/<[a-z/][^>]*>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}
