"use client";

import { useEffect, useRef, useState } from "react";
import { Bottle } from "@/components/bottle";
import { primaryButton, secondaryButton } from "@/components/button-style";
import { lookOf, type FoundProduct } from "@/lib/product";
import { activesOf } from "@/lib/understand";

/**
 * 찾은 제품이 맞는지 묻는 창. 틀리면 비슷한 제품을 고르거나 이름을 고쳐 다시 찾는다.
 * 맞다고 하기 전에는 등록 화면을 채우지 않는다.
 */
export function ConfirmDialog({
  found,
  onRight,
  onRetry,
  onManual,
  onClose,
}: {
  found: FoundProduct;
  onRight: () => void;
  /** 고친 이름으로 다시 찾기 */
  onRetry: (name: string) => void;
  onManual: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wrong, setWrong] = useState(!found.identified);
  const [name, setName] = useState([found.brand, found.name].filter(Boolean).join(" "));

  useEffect(() => dialog.current?.showModal(), []);

  const actives = activesOf(found);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[calc(100%-2.5rem)] max-w-sm overflow-y-auto rounded-3xl bg-paper px-6 py-7 text-ink backdrop:bg-ink/50"
    >
      {wrong ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) onRetry(name.trim());
          }}
        >
          <h2 id="confirm-title" className="emph text-xl">
            {found.identified ? "어떤 제품인가요?" : "제품을 찾지 못했어요"}
          </h2>
          {found.candidates.length > 0 && (
            <>
              <p className="mt-1 text-[15px] text-sub">이 중에 있으면 눌러 주세요.</p>
              <ul className="mt-3 space-y-2">
                {found.candidates.map((candidate) => (
                  <li key={candidate}>
                    <button
                      type="button"
                      onClick={() => onRetry(candidate)}
                      className="min-h-12 w-full rounded-2xl bg-blush px-4 py-2 text-left"
                    >
                      {candidate}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <label className="mt-6 block">
            <span className="text-[15px] text-sub">브랜드와 제품 이름을 고쳐 주세요</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              autoComplete="off"
              className="mt-1 w-full border-b border-line bg-transparent py-2 text-lg focus:border-cocoa focus:outline-none"
            />
          </label>
          <button type="submit" className={`mt-6 ${primaryButton}`}>
            다시 찾기
          </button>
          <button type="button" onClick={onManual} className="mt-2 h-12 w-full text-sub">
            직접 입력하기
          </button>
        </form>
      ) : (
        <div className="text-center">
          <h2 id="confirm-title" className="emph text-xl">
            이 제품이 맞나요?
          </h2>
          {found.category && (
            <div className="mt-6 flex justify-center">
              <Bottle look={lookOf({ ...found, category: found.category })} />
            </div>
          )}
          <p className="mt-5 text-[15px] text-sub">
            {[found.brand, found.category].filter(Boolean).join(" · ")}
          </p>
          <p className="emph mt-0.5 text-lg leading-snug">{found.name}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-sub">
            {found.ingredients.length > 0
              ? `성분 ${found.ingredients.length}개를 찾았어요.`
              : "성분표는 찾지 못했어요."}
            {actives.length > 0 && ` 액티브: ${actives.join(", ")}`}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setWrong(true)} className={secondaryButton}>
              틀림
            </button>
            <button type="button" onClick={onRight} className={primaryButton}>
              맞음
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
