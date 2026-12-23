"use client";

import { useEffect, useRef, useState } from "react";
import { primaryButton } from "@/components/button-style";
import { SourceLinks } from "@/components/source-links";
import { preparePhoto } from "@/lib/photo";
import {
  MAX_PHOTO_BYTES,
  MAX_PHOTO_PARTS,
  type Category,
  type FoundProduct,
} from "@/lib/product";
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
  const [found, setFound] = useState<FoundProduct>();
  const [manual, setManual] = useState(!aiReady);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (found) result.current?.scrollIntoView({ behavior: "smooth" });
  }, [found]);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!name.trim() && photos.length === 0) {
      setError("제품 이름을 적거나 사진을 골라 주세요.");
      return;
    }
    setSearching(true);
    try {
      setFound(await requestSearch(name, photos));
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
        <form onSubmit={search} className="px-6 pt-8">
          <p className="leading-relaxed text-sub">
            이름만 적어도 되고, 사진만 올려도 돼요. AI가 성분과 발림감을
            찾아 줘요.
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
          <p aria-live="polite" className="mt-3 text-center text-sm text-sub">
            {searching && "웹까지 찾아보느라 1~2분 걸릴 수 있어요."}
          </p>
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
        {found && <FoundNotice found={found} ownedRoles={ownedRoles} />}
        {(found || manual) && (
          // 새로 찾을 때마다 찾은 값으로 다시 채운다
          <ProductForm
            key={found ? JSON.stringify(found) : "manual"}
            initial={{
              name,
              ...found,
              category: found?.category ?? initialCategory,
              expires_on: expiresOn || null,
            }}
          />
        )}
      </div>
    </>
  );
}

class SearchError extends Error {}

async function requestSearch(
  name: string,
  photos: File[],
): Promise<FoundProduct> {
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
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    throw new SearchError(
      json?.error ?? "찾는 데 너무 오래 걸렸어요. 다시 눌러 주세요.",
    );
  }
  return json;
}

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
  found,
  ownedRoles,
}: {
  found: FoundProduct;
  ownedRoles: string[];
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
