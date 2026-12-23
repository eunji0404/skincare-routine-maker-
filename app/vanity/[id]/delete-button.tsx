"use client";

import { useState, useTransition } from "react";
import { deleteProduct } from "../actions";

/** 실수로 지우지 않게 한 번 더 물어본다 */
export function DeleteButton({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="mt-2 h-12 w-full text-sub"
      >
        화장대에서 빼기
      </button>
    );
  }

  return (
    <div className="mt-6 text-center">
      <p role="alert">{error ?? "정말 뺄까요? 되돌릴 수 없어요."}</p>
      <div className="mt-2 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => setAsking(false)}
          className="h-12 px-6 text-sub"
        >
          그대로 두기
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteProduct(id);
              if (result?.error) setError(result.error);
            })
          }
          className="emph h-12 px-6 text-rest"
        >
          {pending ? "빼는 중" : "빼기"}
        </button>
      </div>
    </div>
  );
}
