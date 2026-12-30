import { ACTIVE_NAMES } from "@/lib/understand";

/** 성분표에서 찾은 액티브를 보여 주고, 틀리면 고치게 한다 */
export function ActivePicker({
  found,
  picked,
  onChange,
  medicine,
}: {
  /** 앱이 찾은 액티브 */
  found: string[];
  /** 사용자가 고친 액티브. 고친 적이 없으면 null */
  picked: string[] | null;
  onChange: (picked: string[]) => void;
  medicine: boolean;
}) {
  const shown = picked ?? found;

  return (
    <div role="group" aria-labelledby="actives">
      {picked && (
        <input type="hidden" name="actives" value={JSON.stringify(picked)} />
      )}
      <p id="actives" className="emph">
        액티브
      </p>
      <p className="mt-1 text-sm leading-relaxed text-sub">
        성분과 이름을 보고 골라 뒀어요. 홈 기록판에 나오니 다르면 고쳐 주세요.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ACTIVE_NAMES.map((name) => {
          const on = shown.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? shown.filter((n) => n !== name) : [...shown, name])
              }
              className={`h-11 rounded-full px-4 ${on ? "bg-cocoa text-white" : "bg-blush"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
      {medicine && (
        <p className="mt-3 text-sm leading-relaxed text-rest">
          약으로 보여요. 쓰는 방법은 설명서나 처방을 따라 주세요.
        </p>
      )}
    </div>
  );
}
