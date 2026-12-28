/** 로그인 버튼을 놓는 순서 */
export const PROVIDERS = [
  { id: "kakao", name: "카카오" },
  { id: "naver", name: "네이버" },
  { id: "google", name: "구글" },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];

type Env = Record<string, string | undefined>;

/** 키를 넣어 둔 로그인만 고른다. 하나도 없으면 소셜 로그인을 켜지 않은 것이다. */
export function readyProviders(env: Env) {
  if (!env.AUTH_SECRET) return [];
  return PROVIDERS.filter(({ id }) => {
    const key = `AUTH_${id.toUpperCase()}`;
    return env[`${key}_ID`] && env[`${key}_SECRET`];
  });
}

const PROBLEMS: Record<string, string> = {
  Configuration:
    "로그인 키가 맞지 않아요. .env.local의 ID와 SECRET을 다시 복사해 넣고 앱을 껐다 켜 주세요.",
  NoTable:
    "로그인은 됐는데 회원을 저장할 표가 없어요. Supabase에서 supabase/schema.sql을 다시 실행해 주세요.",
  NotSaved:
    "로그인은 됐는데 회원을 저장하지 못했어요. Supabase 주소와 키를 확인하고 다시 눌러 주세요.",
};

/** 로그인하지 못하고 돌아왔을 때의 안내 문구 */
export function loginProblem(code: string | undefined): string | null {
  if (!code) return null;
  return PROBLEMS[code] ?? "로그인하지 못했어요. 다시 눌러 주세요.";
}
