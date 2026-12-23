import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * 누가 무엇을 볼 수 있는지 정한다. 저장하는 곳(lib/storage.ts)과 AI를 부르는
 * 곳이 모두 여기를 거친다.
 *
 * - 주인: 내 화장대와 AI를 쓴다. 원하면 예시 화장대로 바꿔 볼 수 있다.
 * - 손님: 예시 화장대만 쓴다.
 *
 * 배포한 앱에서는 APP_PASSWORD를 넣은 사람이 주인이다. 비밀번호를 정하지 않고
 * 배포하면 모두 손님이다. 내 컴퓨터에서 비밀번호 없이 켜면 주인으로 본다.
 */
const OWNER_COOKIE = "owner";
const EXAMPLE_COOKIE = "example";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: Boolean(process.env.VERCEL),
  path: "/",
} as const;

export async function isOwner(): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password) return !process.env.VERCEL;
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  return token !== undefined && same(token, tokenOf(password));
}

/** 비밀번호가 맞으면 이 브라우저를 주인으로 기억한다 */
export async function unlock(attempt: string): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password || !same(tokenOf(attempt), tokenOf(password))) return false;
  const store = await cookies();
  store.set(OWNER_COOKIE, tokenOf(password), {
    ...cookieOptions,
    maxAge: 60 * 60 * 24 * 90,
  });
  store.delete(EXAMPLE_COOKIE);
  return true;
}

export async function inExample(): Promise<boolean> {
  return !(await isOwner()) || (await cookies()).has(EXAMPLE_COOKIE);
}

/** 주인이 내 화장대와 예시 화장대를 오간다 */
export async function showExample(on: boolean): Promise<void> {
  const store = await cookies();
  if (on) store.set(EXAMPLE_COOKIE, "1", cookieOptions);
  else store.delete(EXAMPLE_COOKIE);
}

/** AI는 하루에 쓸 수 있는 횟수가 정해져 있으므로 주인만 쓴다 */
export async function canUseAi(): Promise<boolean> {
  return Boolean(process.env.GEMINI_API_KEY) && (await isOwner());
}

// 쿠키에 비밀번호를 그대로 넣지 않는다. 비밀번호를 바꾸면 전에 연 브라우저는 다시 잠긴다.
function tokenOf(password: string): string {
  return createHmac("sha256", password).update("내 화장대 주인").digest("hex");
}

function same(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}
