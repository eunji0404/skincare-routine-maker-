"use client";

import { useState, useTransition } from "react";
import { recordRoutine } from "@/app/logs/actions";
import type { Time } from "@/lib/actives";
import { CATEGORIES, type Category } from "@/lib/product";
import { primaryButton } from "./button-style";
import { ChoiceRow } from "./choice-row";

export type ProductChoice = { id: string; name: string; category: Category };

/** 실제로 바른 제품을 골라서 그때의 기록을 통째로 바꾼다 */
export function RoutineEditor({
  date,
  time,
  products,
  initial,
  states,
  onDone,
}: {
  date: string;
  time: Time;
  /** 화장대에 있는 모든 제품 */
  products: ProductChoice[];
  /** 처음에 골라 둘 제품의 id */
  initial: string[];
  states?: string[];
  onDone: (productIds: string[]) => void;
}) {
  const [picked, setPicked] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      const result = await recordRoutine({
        date,
        time,
        productIds: picked,
        replace: true,
        states,
      }).catch(() => ({ error: "연결이 끊겼어요. 다시 눌러 주세요." }));
      setError(result.error);
      if (!result.error) onDone(picked);
    });
  }

  return (
    <div>
      <div role="group" aria-label="바른 제품" className="-mx-6 border-t border-line">
        {CATEGORIES.flatMap((category) =>
          products
            .filter((product) => product.category === category)
            .map(({ id, name }) => (
              <ChoiceRow
                key={id}
                label={name}
                hint={category}
                on={picked.includes(id)}
                onToggle={() =>
                  setPicked(
                    picked.includes(id)
                      ? picked.filter((other) => other !== id)
                      : [...picked, id],
                  )
                }
              />
            )),
        )}
      </div>
      {error && (
        <p role="alert" className="mt-4 text-center text-rest">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={handleSave}
        className={`mt-5 ${primaryButton}`}
      >
        {pending ? "기록하는 중" : "이렇게 기록하기"}
      </button>
    </div>
  );
}
