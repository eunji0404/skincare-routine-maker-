// 배포 서버의 시계는 한국 시간이 아니므로 시간대를 직접 지정한다.
const TIME_ZONE = "Asia/Seoul";
const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘 날짜 (예: 12월 23일 수요일) */
export function formatToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TIME_ZONE,
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(now);
}

/** 오늘까지 최근 7일의 요일과 날짜. 마지막이 오늘이다. */
export function lastSevenDays(
  now: Date = new Date(),
): { weekday: string; day: string }[] {
  const weekday = new Intl.DateTimeFormat("ko-KR", {
    timeZone: TIME_ZONE,
    weekday: "short",
  });
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    day: "numeric",
  });

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() - (6 - i) * DAY_MS);
    return { weekday: weekday.format(date), day: day.format(date) };
  });
}
