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

/** 한국 날짜를 "2026-12-23" 모양으로. 날짜끼리 비교하거나 저장할 때 쓴다. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(now);
}

/** "2026-02-30"처럼 달력에 없는 날짜는 걸러 낸다 */
export function isIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** from에서 to까지 며칠인지. to가 더 이르면 음수 */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

/** "2026-12-25" → "12월 25일" */
export function formatDay(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${month}월 ${day}일`;
}

/** 한국 시각으로 지금 몇 시인지 (0~23) */
export function currentHour(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(now),
  );
}

/** "2027-03-01" → "2027년 3월 1일" */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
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
