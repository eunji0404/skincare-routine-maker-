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

/**
 * 지금 바를 루틴이 언제 것인지. 자정이 지나도 새벽 4시까지는 전날 저녁으로 본다.
 */
export function currentSlot(now: Date = new Date()): { date: string; time: "am" | "pm" } {
  const today = todayIso(now);
  const hour = currentHour(now);
  if (hour < 4) return { date: addDays(today, -1), time: "pm" };
  return { date: today, time: hour < 12 ? "am" : "pm" };
}

/** 달력에 그릴 날짜. 일요일부터 시작하고 앞의 빈칸은 null */
export function monthDays(iso: string): (string | null)[] {
  const first = `${iso.slice(0, 7)}-01`;
  const blanks = new Date(first).getUTCDay();
  const next = shiftMonth(first, 1);
  return [
    ...Array.from({ length: blanks }, () => null),
    ...Array.from({ length: daysBetween(first, next) }, (_, i) => addDays(first, i)),
  ];
}

/** 몇 달 앞이나 뒤의 1일 */
export function shiftMonth(iso: string, months: number): string {
  const [year, month] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 10);
}
