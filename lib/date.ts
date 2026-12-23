/**
 * 화면에 보여줄 오늘 날짜 (예: 12월 23일 수요일).
 * 배포 서버의 시계는 한국 시간이 아니므로 시간대를 직접 지정한다.
 */
export function formatToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(now);
}
