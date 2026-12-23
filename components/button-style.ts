const BASE =
  "flex h-15 w-full items-center justify-center rounded-full text-lg";

export const primaryButton = `${BASE} bg-ink text-white`;

/** 아직 연결되지 않은 기능의 버튼 */
export const pendingButton = `${BASE} border border-shelf text-sub`;

export const secondaryButton = `${BASE} border border-ink`;
