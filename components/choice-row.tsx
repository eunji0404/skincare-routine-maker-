/** 눌러서 켜고 끄는 한 줄짜리 선택지 */
export function ChoiceRow({
  label,
  hint,
  on,
  onToggle,
  stacked = false,
}: {
  label: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
  /** 말이 길 때 설명을 아랫줄에 놓는다 */
  stacked?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={`flex min-h-17 w-full items-center gap-3 border-b border-line px-6 text-left -outline-offset-2 ${
        on ? "bg-wall" : ""
      }`}
    >
      <span className={stacked ? "flex-1 py-3" : "contents"}>
        <span className={`${stacked ? "block" : "min-w-25 py-3"} text-xl ${on ? "emph" : ""}`}>
          {label}
        </span>
        <span className={`text-sm text-sub ${stacked ? "block empty:hidden" : "flex-1"}`}>
          {hint}
        </span>
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`size-6 shrink-0 text-rose ${on ? "" : "invisible"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M4 12.5l5.5 5.5L20 7" />
      </svg>
    </button>
  );
}
