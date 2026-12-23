"use client";

import { Bottle } from "@/components/bottle";
import { SHAPES, type Look } from "@/lib/look";

/** 선반에 놓일 그림을 보면서 용기 모양과 색을 고친다 */
export function LookEditor({
  look,
  fallback,
  onChange,
}: {
  look: Look | null;
  /** 아직 고른 모습이 없을 때 보여 줄 그림 */
  fallback: Look;
  onChange: (look: Look) => void;
}) {
  const shown = look ?? fallback;
  const update = (change: Partial<Look>) => onChange({ ...shown, ...change });

  return (
    <div>
      <input type="hidden" name="look" value={JSON.stringify(look)} />
      <p className="emph">선반에 놓일 모습</p>
      <div className="mt-3 flex gap-4">
        <div className="flex h-44 w-28 shrink-0 items-end justify-center border-b-8 border-shelf bg-wall">
          <Bottle
            look={shown}
            className={shown.shape === "jar" ? "h-20 w-auto" : "h-38 w-auto"}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div role="group" aria-label="용기 모양" className="flex flex-wrap gap-x-4">
            {SHAPES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={shown.shape === key}
                onClick={() => update({ shape: key })}
                className={`h-10 ${
                  shown.shape === key
                    ? "emph underline underline-offset-4"
                    : "text-sub"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-5">
            <ColorInput
              label="몸통"
              value={shown.body}
              onChange={(body) => update({ body })}
            />
            <ColorInput
              label="뚜껑"
              value={shown.cap}
              onChange={(cap) => update({ cap })}
            />
          </div>
          <label className="mt-1 block text-[15px]">
            용기 글자
            <input
              value={shown.text}
              maxLength={20}
              autoComplete="off"
              onChange={(e) => update({ text: e.target.value })}
              className="w-full border-b border-shelf bg-transparent py-1 focus:border-ink focus:outline-none"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex h-11 items-center gap-2 text-[15px]">
      {label}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-8 cursor-pointer"
      />
    </label>
  );
}
