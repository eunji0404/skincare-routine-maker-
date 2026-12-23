"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { primaryButton } from "@/components/button-style";
import { PaperItem } from "@/components/paper-item";
import { RunSteps } from "@/components/run-steps";
import { SourceLinks } from "@/components/source-links";
import { preparePhoto } from "@/lib/photo";
import {
  MAX_PHOTO_BYTES,
  MAX_PHOTO_PARTS,
  type Category,
  type FoundProduct,
} from "@/lib/product";
import type { SearchEvent, Step } from "@/lib/research";
import { understand } from "@/lib/understand";
import { ExpiryField } from "../expiry-field";
import { ProductForm } from "../product-form";
import { UnderstandingView } from "../understanding-view";

/** 이름이나 사진으로 제품을 찾고, 찾은 값을 등록 화면에 채워 준다 */
export function ProductFinder({
  initialCategory,
  aiReady,
  ownedRoles,
}: {
  initialCategory?: Category;
  aiReady: boolean;
  /** 이미 화장대에 있는 제품들의 정체 (예: 수분 세럼) */
  ownedRoles: string[];
}) {
  const [name, setName] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string>();
  /** 지금까지 조사 Agent가 한 일 */
  const [steps, setSteps] = useState<Step[]>([]);
  const [finding, setFinding] = useState<Finding>();
  const found = finding?.product;
  const [manual, setManual] = useState(!aiReady);
  const result = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (finding) result.current?.scrollIntoView({ behavior: "smooth" });
  }, [finding]);

  // 새로 한 일이 아래쪽 메뉴에 가리지 않게 따라 내려간다
  useEffect(() => {
    if (searching) progress.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [searching, steps]);

  async function search(name: string) {
    setError(undefined);
    if (!name.trim() && photos.length === 0) {
      setError("제품 이름을 적거나 사진을 골라 주세요.");
      return;
    }
    setSearching(true);
    setSteps([]);
    try {
      setFinding(
        await requestSearch(name, photos, (step) => setSteps((steps) => [...steps, step])),
      );
    } catch (e) {
      setError(
        e instanceof SearchError
          ? e.message
          : "연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.",
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <>
      {aiReady ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            search(name);
          }}
          className="px-6 pt-8"
        >
          <p className="leading-relaxed text-sub">
            이름만 적어도 되고, 사진만 올려도 돼요. AI가 성분과 발림감,
            성분을 다룬 논문을 찾아 줘요.
          </p>
          <label className="mt-6 block">
            <span className="emph">제품 이름</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              autoComplete="off"
              placeholder="브랜드까지 적으면 더 잘 찾아요"
              className="mt-2 w-full border-b border-line bg-transparent py-2 text-lg placeholder:text-sub/70 focus:border-rose focus:outline-none"
            />
          </label>

          <div className="mt-8">
            <ExpiryField
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
            />
          </div>

          <PhotoPicker photos={photos} onChange={setPhotos} />

          {error && (
            <p role="alert" className="mt-5 text-center text-rest">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={searching}
            className={`mt-6 ${primaryButton}`}
          >
            {searching ? "찾는 중" : "AI로 찾기"}
          </button>
          <p className="mt-3 text-[13px] leading-relaxed text-sub">
            이름과 사진은 Google의 AI(Gemini)로 보내요. 무료 키를 쓰는 동안에는
            Google이 서비스를 개선하는 데 쓸 수 있으니, 얼굴이나 개인정보가 나온
            사진은 올리지 마세요.
          </p>
          {searching && (
            <div className="mt-6">
              <RunSteps steps={steps} />
              <p ref={progress} role="status" className="mt-2 pl-4 text-[15px] text-rose">
                {steps.length === 0
                  ? "조사를 시작했어요. 2분쯤 걸릴 수 있어요."
                  : "다음에 할 일을 고르고 있어요."}
              </p>
            </div>
          )}
          {!found && !manual && (
            <button
              type="button"
              onClick={() => setManual(true)}
              className="h-12 w-full text-sub"
            >
              직접 입력하기
            </button>
          )}
        </form>
      ) : (
        <p className="px-6 pt-8 text-sm leading-relaxed text-sub">
          AI 키를 넣으면 이름이나 사진으로 자동으로 찾을 수 있어요. 지금은
          직접 입력해 주세요.
        </p>
      )}

      <div ref={result}>
        {finding && (
          <FoundNotice
            finding={finding}
            ownedRoles={ownedRoles}
            searching={searching}
            onPick={(candidate) => {
              setName(candidate);
              search(candidate);
            }}
          />
        )}
        {(found || manual) && (
          // 새로 찾을 때마다 찾은 값으로 다시 채운다
          <ProductForm
            key={found ? JSON.stringify(found) : "manual"}
            initial={{
              ...found,
              name: found?.name || name,
              category: found?.category ?? initialCategory,
              expires_on: expiresOn || null,
            }}
          />
        )}
      </div>
    </>
  );
}

type Finding = Omit<Extract<SearchEvent, { type: "done" }>, "type">;

class SearchError extends Error {}

async function requestSearch(
  name: string,
  photos: File[],
  onStep: (step: Step) => void,
): Promise<Finding> {
  let parts: Blob[];
  try {
    parts = (await Promise.all(photos.map(preparePhoto))).flat();
  } catch {
    throw new SearchError("사진을 열지 못했어요. 다른 사진으로 해 주세요.");
  }
  const bytes = parts.reduce((sum, part) => sum + part.size, 0);
  if (parts.length > MAX_PHOTO_PARTS || bytes > MAX_PHOTO_BYTES) {
    throw new SearchError(
      "사진이 너무 많거나 길어요. 성분표가 나온 부분만 잘라서 올려 주세요.",
    );
  }

  const body = new FormData();
  body.set("name", name);
  parts.forEach((part) => body.append("photo", part, "photo.jpg"));

  const response = await fetch("/api/product-search", { method: "POST", body });
  if (!response.ok || !response.body) {
    const json = await response.json().catch(() => null);
    throw new SearchError(json?.error ?? TOO_SLOW);
  }

  // 한 줄에 하나씩 온다. 줄이 중간에 끊겨 올 수 있어서 모아 가며 읽는다.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new SearchError(TOO_SLOW);
    const lines = (text + value).split("\n");
    text = lines.pop() ?? "";
    for (const line of lines) {
      const event: SearchEvent = JSON.parse(line);
      if (event.type === "step") onStep(event.step);
      else if (event.type === "error") throw new SearchError(event.error);
      else return event;
    }
  }
}

const TOO_SLOW = "찾는 데 너무 오래 걸렸어요. 다시 눌러 주세요.";

function PhotoPicker({
  photos,
  onChange,
}: {
  photos: File[];
  onChange: (photos: File[]) => void;
}) {
  return (
    <div className="mt-8">
      <p className="emph">사진</p>
      <p className="mt-1 text-sm leading-relaxed text-sub">
        제품 앞면, 성분표, 올리브영 캡처 모두 돼요.
      </p>
      <label className="relative mt-3 flex h-13 cursor-pointer items-center justify-center rounded-full border border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => {
            onChange([...photos, ...(e.target.files ?? [])]);
            // 같은 사진을 뺐다가 다시 고를 수 있게 비운다
            e.target.value = "";
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        사진 고르기
      </label>
      {photos.length > 0 && (
        <ul className="mt-2">
          {photos.map((photo, i) => (
            <li
              key={`${photo.name}-${i}`}
              className="flex items-center justify-between border-b border-line"
            >
              <span className="truncate text-[15px]">{photo.name}</span>
              <button
                type="button"
                aria-label={`${photo.name} 빼기`}
                onClick={() => onChange(photos.filter((_, j) => j !== i))}
                className="h-11 shrink-0 pl-4 text-[15px] text-sub"
              >
                빼기
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FoundNotice({
  finding: { product: found, evidence, run },
  ownedRoles,
  searching,
  onPick,
}: {
  finding: Finding;
  ownedRoles: string[];
  searching: boolean;
  onPick: (candidate: string) => void;
}) {
  const understanding = found.category
    ? understand({ ...found, category: found.category })
    : null;

  return (
    <section aria-live="polite" className="mt-10 bg-wall px-6 py-6">
      {understanding && (
        <UnderstandingView
          understanding={understanding}
          sameRoleCount={
            ownedRoles.filter((role) => role === understanding.role).length
          }
        />
      )}
      <h2 className="emph mt-8 text-lg first:mt-0">
        맞는지 확인하고 화장대에 넣어 주세요
      </h2>
      <p className="mt-1 text-[15px] leading-relaxed text-sub">
        {ingredientsMessage(found)}
      </p>
      {found.source_urls.length > 0 && <SourceLinks urls={found.source_urls} />}

      {run.handover.length > 0 && (
        <>
          <h3 className="emph mt-6">직접 확인할 것</h3>
          <ul className="mt-1 space-y-1 text-[15px] leading-relaxed">
            {run.handover.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}
      {found.candidates.length > 0 && (
        <ul className="mt-3 space-y-2">
          {found.candidates.map((candidate) => (
            <li key={candidate}>
              <button
                type="button"
                disabled={searching}
                onClick={() => onPick(candidate)}
                className="min-h-11 w-full rounded-2xl border border-line bg-paper px-4 py-2 text-left"
              >
                {candidate}
              </button>
            </li>
          ))}
        </ul>
      )}

      {evidence.length > 0 && (
        <>
          <h3 className="emph mt-6">성분을 다룬 논문</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-sub">
            제품이 아니라 성분을 시험한 연구예요. 저장해 두고 오늘의 조합에서 이유와
            함께 보여 드려요.
          </p>
          <ul>
            {evidence.map(({ ingredient, papers }) => (
              <li key={ingredient} className="border-b border-line py-3 last:border-0">
                <p className="emph text-[15px]">{ingredient}</p>
                {papers.length === 0 && <p className="text-[15px] text-sub">찾은 논문 없음</p>}
                {papers.map((paper) => (
                  <PaperItem key={paper.pmid} paper={paper} />
                ))}
              </li>
            ))}
          </ul>
        </>
      )}

      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2.5 text-[15px]">
          Agent가 찾은 과정 보기
        </summary>
        <RunSteps steps={run.steps} />
        <Link
          href="/research"
          className="inline-flex min-h-11 items-center text-[15px] underline underline-offset-4"
        >
          지난 조사 기록
        </Link>
      </details>
    </section>
  );
}

function ingredientsMessage(found: FoundProduct): string {
  if (found.ingredients_from === "web") {
    return "성분은 아래 웹 페이지에서 찾았어요. 리뉴얼되면 달라질 수 있으니 제품 뒷면과 비교해 보세요.";
  }
  if (found.ingredients_from === "photo") {
    return found.ingredients_complete
      ? "성분은 올린 사진에서 읽었어요. 잘못 읽은 글자가 없는지 봐 주세요."
      : "사진에서 성분을 일부만 읽었어요. 빠진 성분을 채우거나 성분표를 더 가까이 찍어 다시 찾아 주세요.";
  }
  return "믿을 만한 성분 정보를 찾지 못해서 비워 뒀어요. 성분표 사진을 올리면 읽어 드릴게요.";
}
