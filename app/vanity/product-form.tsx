"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { primaryButton } from "@/components/button-style";
import {
  CATEGORIES,
  CLEANSER_TYPES,
  defaultLook,
  splitIngredients,
  TEXTURES,
  type Category,
  type ProductInput,
} from "@/lib/product";
import { activesOf, isMedicine } from "@/lib/understand";
import { saveProduct } from "./actions";
import { ActivePicker } from "./active-picker";
import { ExpiryField } from "./expiry-field";
import { LookEditor } from "./look-editor";

const INPUT =
  "mt-2 w-full border-b border-line bg-transparent py-2 text-lg placeholder:text-sub/70 focus:border-rose focus:outline-none";

export function ProductForm({
  id,
  initial: product = {},
}: {
  /** 고치는 제품의 id. 새 제품이면 비워 둔다. */
  id?: string;
  /** 미리 채워 둘 값 */
  initial?: Partial<ProductInput>;
}) {
  const [category, setCategory] = useState<Category | undefined>(
    product.category,
  );
  const [name, setName] = useState(product.name ?? "");
  const [ingredients, setIngredients] = useState(product.ingredients ?? []);
  const found = activesOf({ name, ingredients, concepts: product.concepts });
  // 저장된 액티브가 앱이 찾은 것과 다르면 사용자가 고친 것이다
  const [pickedActives, setPickedActives] = useState<string[] | null>(
    product.actives && String(product.actives) !== String(found)
      ? product.actives
      : null,
  );
  const [look, setLook] = useState(product.look ?? null);
  const [estimated, setEstimated] = useState(product.estimated ?? false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // form의 action 대신 onSubmit을 써서, 저장에 실패해도 적은 내용이 지워지지 않게 한다
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(undefined);
    startTransition(async () => {
      const result = await saveProduct(id ?? null, form);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-9 px-6 pt-8">
      <input type="hidden" name="estimated" value={String(estimated)} />
      {product.source_urls?.map((url) => (
        <input key={url} type="hidden" name="source_url" value={url} />
      ))}

      <input
        type="hidden"
        name="concepts"
        value={JSON.stringify(product.concepts ?? [])}
      />

      <fieldset>
        <legend className="emph">종류</legend>
        <Choices
          name="category"
          options={CATEGORIES}
          defaultValue={category}
          onChange={(value) => setCategory(value as Category)}
        />
      </fieldset>

      {category === "클렌징" && (
        <fieldset>
          <legend className="emph">클렌징 종류</legend>
          <Choices
            name="cleanser_type"
            options={CLEANSER_TYPES}
            defaultValue={product.cleanser_type ?? undefined}
          />
        </fieldset>
      )}

      <label className="block">
        <span className="emph">제품 이름</span>
        <input
          name="name"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          className={INPUT}
        />
      </label>

      <ExpiryField
        name="expires_on"
        defaultValue={product.expires_on ?? undefined}
      />

      <label className="block">
        <span className="emph">브랜드</span> <Optional />
        <input
          name="brand"
          maxLength={100}
          defaultValue={product.brand}
          autoComplete="off"
          className={INPUT}
        />
      </label>

      {category !== "클렌징" && (
        <div>
          <p>
            <span className="emph">발림감</span>{" "}
            {estimated ? (
              <span className="text-sm text-rest">추정</span>
            ) : (
              <Optional />
            )}
          </p>
          <p className="mt-1 text-sm text-sub">
            {estimated
              ? "AI가 짐작한 점수예요. 써 본 느낌과 다르면 고쳐 주세요."
              : "모르면 비워 두세요. 한 번 더 누르면 지워져요."}
          </p>
          <div className="mt-5 space-y-6">
            {TEXTURES.map(({ key, label, low, high }) => (
              <ScoreInput
                key={key}
                name={key}
                label={label}
                low={low}
                high={high}
                initial={product[key] ?? null}
                onEdit={() => setEstimated(false)}
              />
            ))}
          </div>
        </div>
      )}

      <LookEditor
        look={look}
        fallback={defaultLook(category ?? "기타")}
        onChange={setLook}
      />

      <label className="block">
        <span className="emph">성분</span> <Optional />
        <textarea
          name="ingredients"
          rows={4}
          defaultValue={product.ingredients?.join(", ")}
          onChange={(e) => setIngredients(splitIngredients(e.target.value))}
          placeholder="정제수, 글리세린, 나이아신아마이드"
          className={INPUT}
        />
        <span className="mt-1 block text-sm text-sub">
          쉼표로 나눠 적어 주세요.
        </span>
      </label>

      <ActivePicker
        found={found}
        picked={pickedActives}
        onChange={setPickedActives}
        medicine={isMedicine({ name, ingredients })}
      />

      <div>
        {error && (
          <p role="alert" className="mb-4 text-center text-rest">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "저장하는 중" : "저장하기"}
        </button>
        <Link
          href={id ? `/vanity/${id}` : "/vanity"}
          className="mt-2 flex h-12 items-center justify-center text-sub"
        >
          취소
        </Link>
      </div>
    </form>
  );
}

function Optional() {
  return <span className="text-sm text-sub">선택</span>;
}

function Choices({
  name,
  options,
  defaultValue,
  onChange,
}: {
  name: string;
  options: readonly string[];
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option}
          className="relative flex h-11 cursor-pointer items-center rounded-full bg-blush px-4 has-checked:bg-rose has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
        >
          <input
            type="radio"
            name={name}
            value={option}
            required
            defaultChecked={option === defaultValue}
            onChange={() => onChange?.(option)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {option}
        </label>
      ))}
    </div>
  );
}

function ScoreInput({
  name,
  label,
  low,
  high,
  initial,
  onEdit,
}: {
  name: string;
  label: string;
  low: string;
  high: string;
  initial: number | null;
  onEdit: () => void;
}) {
  const [value, setValue] = useState(initial);

  return (
    <div role="group" aria-label={label}>
      <input type="hidden" name={name} value={value ?? ""} />
      <p>{label}</p>
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            aria-label={`${label} ${n}점`}
            onClick={() => {
              setValue(value === n ? null : n);
              onEdit();
            }}
            className={`h-11 rounded-lg ${
              value !== null && n <= value ? "bg-rose text-white" : "bg-blush"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[13px] text-sub">
        <span>{low}</span>
        <span>{high}</span>
      </p>
    </div>
  );
}
