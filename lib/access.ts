import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import { todayIso } from "./date";
import { supabase } from "./db";
import { readyProviders } from "./login";
import type { SkinType } from "./skin-type";
import { findUser, type User } from "./users-db";

/**
 * 누가 무엇을 볼 수 있는지 정한다. 저장하는 곳(lib/storage.ts)과 AI를 부르는
 * 곳이 모두 여기를 거친다.
 *
 * - 주인: 내 화장대와 AI를 쓴다. 원하면 예시 화장대로 바꿔 볼 수 있다.
 * - 손님: 예시 화장대만 쓴다.
 *
 * 소셜 로그인 키를 넣었으면 로그인한 사람마다 자기 화장대의 주인이다.
 *
 * 키가 없으면 화장대는 하나뿐이다. 배포한 앱에서는 APP_PASSWORD를 넣은 사람이
 * 주인이고, 비밀번호를 정하지 않고 배포하면 모두 손님이다. 내 컴퓨터에서
 * 비밀번호 없이 켜면 주인으로 본다.
 */
const OWNER_COOKIE = "owner";
const EXAMPLE_COOKIE = "example";
const SKIN_LATER_COOKIE = "skin_later";

/** 한 사람이 하루에 AI를 부를 수 있는 횟수. 무료 한도를 한 사람이 다 쓰지 않게 한다. */
const AI_PER_DAY = 30;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: Boolean(process.env.VERCEL),
  path: "/",
} as const;

export function usesSocialLogin(): boolean {
  return readyProviders(process.env).length > 0;
}

/** 로그인한 사람. 탈퇴한 사람의 쿠키가 남아 있으면 로그인하지 않은 것으로 본다. */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!usesSocialLogin()) return null;
  const id = (await auth())?.user?.id;
  return id ? findUser(id) : null;
});

export async function isOwner(): Promise<boolean> {
  if (usesSocialLogin()) return (await currentUser()) !== null;
  const password = process.env.APP_PASSWORD;
  if (!password) return !process.env.VERCEL;
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  return token !== undefined && same(token, tokenOf(password));
}

/** 비밀번호가 맞으면 이 브라우저를 주인으로 기억한다 */
export async function unlock(attempt: string): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password || !isPassword(attempt)) return false;
  const store = await cookies();
  store.set(OWNER_COOKIE, tokenOf(password), {
    ...cookieOptions,
    maxAge: 60 * 60 * 24 * 90,
  });
  store.delete(EXAMPLE_COOKIE);
  return true;
}

/** 로그인 전의 화장대를 가져갈 수 있는지. 내 컴퓨터에서는 비밀번호를 정하지 않아도 된다. */
export function canMoveOld(attempt: string): boolean {
  return process.env.APP_PASSWORD ? isPassword(attempt) : !process.env.VERCEL;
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

/** 추천에 쓸 내 피부타입. 예시 화장대는 다른 사람의 것이니 쓰지 않는다. */
export async function mySkinType(): Promise<SkinType | null> {
  return (await inExample()) ? null : ((await currentUser())?.skin_type ?? null);
}

/** 피부타입 고르기를 먼저 보여 줄지. 전에 가입한 사람도 아직 고르지 않았으면 보여 준다. */
export async function needsSkinChoice(): Promise<boolean> {
  const user = await currentUser();
  if (!user || user.skin_type || (await inExample())) return false;
  return (await cookies()).get(SKIN_LATER_COOKIE)?.value !== user.id;
}

/** "나중에 할게요"를 누르면 일주일 동안 다시 묻지 않는다 */
export async function postponeSkinChoice(userId: string): Promise<void> {
  (await cookies()).set(SKIN_LATER_COOKIE, userId, {
    ...cookieOptions,
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** AI는 하루에 쓸 수 있는 횟수가 정해져 있으므로 주인만 쓴다 */
export async function canUseAi(): Promise<boolean> {
  return Boolean(process.env.GEMINI_API_KEY) && (await isOwner());
}

/** AI를 부르기 바로 전에 한 번 센다. 오늘 쓸 횟수가 남지 않았으면 false */
export async function takeAiTurn(): Promise<boolean> {
  if (!(await canUseAi())) return false;
  const user = await currentUser();
  const client = supabase();
  if (!user || !client) return true;
  const { data, error } = await client.rpc("take_ai_turn", {
    who: user.id,
    day: todayIso(),
    most: AI_PER_DAY,
  });
  if (error) throw new Error(error.message);
  return data === true;
}

function isPassword(attempt: string): boolean {
  const password = process.env.APP_PASSWORD;
  return Boolean(password) && same(tokenOf(attempt), tokenOf(password!));
}

// 쿠키에 비밀번호를 그대로 넣지 않는다. 비밀번호를 바꾸면 전에 연 브라우저는 다시 잠긴다.
function tokenOf(password: string): string {
  return createHmac("sha256", password).update("내 화장대 주인").digest("hex");
}

function same(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}
