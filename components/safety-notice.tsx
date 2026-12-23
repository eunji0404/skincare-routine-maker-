/** 추천이나 피부 상태를 다루는 화면 아래에 항상 넣는 안내 문구 */
export function SafetyNotice() {
  return (
    <p className="mt-6 text-[13px] leading-relaxed text-sub">
      이 앱은 피부를 진단하거나 치료하지 않아요. 자극이나 트러블이 심하거나
      오래가면 피부과 상담을 받아 보세요.
    </p>
  );
}
