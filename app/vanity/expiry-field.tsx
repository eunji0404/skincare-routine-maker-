/** 유통기한 입력. 몰라도 저장할 수 있다. */
export function ExpiryField(
  props: Pick<
    React.ComponentProps<"input">,
    "name" | "value" | "defaultValue" | "onChange"
  >,
) {
  return (
    <label className="block">
      <span className="emph">유통기한</span>{" "}
      <span className="text-sm text-sub">선택</span>
      <input
        type="date"
        max="2099-12-31"
        {...props}
        className="mt-2 block h-12 w-full appearance-none border-b border-line bg-transparent text-left text-lg focus:border-cocoa focus:outline-none"
      />
      <span className="mt-1 block text-sm text-sub">모르면 비워 두세요.</span>
    </label>
  );
}
