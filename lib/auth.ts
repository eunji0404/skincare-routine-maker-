import "server-only";

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Kakao from "next-auth/providers/kakao";
import Naver from "next-auth/providers/naver";
import { DbError, NO_TABLE } from "./db";
import type { ProviderId } from "./login";
import { signUp } from "./users-db";

/**
 * 네이버, 카카오, 구글 로그인. Auth.js(next-auth)가 각 회사와 주고받는 일을 맡는다.
 *
 * 키는 .env.local 의 AUTH_KAKAO_ID, AUTH_KAKAO_SECRET 같은 값을 알아서 읽는다.
 * 비밀번호는 각 회사가 확인하므로 이 앱에 저장하지 않는다. 이메일도 받지 않는다.
 */

// state는 다른 사이트가 몰래 로그인시키는 것을 막는다. 네이버는 꼭 있어야 한다.
const checks: ("pkce" | "state")[] = ["pkce", "state"];

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [
    Kakao({ checks }),
    Naver({
      checks,
      // scope를 비우고 키를 본문에 담는 것이 네이버 안내대로다
      authorization: "https://nid.naver.com/oauth2.0/authorize?scope",
      client: { token_endpoint_auth_method: "client_secret_post" },
    }),
    Google({ checks, authorization: { params: { scope: "openid profile" } } }),
  ],
  // 로그인한 상태는 암호화한 쿠키에 둔다
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 90 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    /** 회사가 확인해 준 사람을 저장한다. 처음 온 사람이면 이때 가입된다. */
    async signIn({ account, user }) {
      if (!account) return false;
      try {
        user.id = await signUp(
          account.provider as ProviderId,
          account.providerAccountId,
          user.name ?? null,
        );
        return true;
      } catch (error) {
        console.error("가입 저장 실패:", error);
        const noTable = error instanceof DbError && error.code === NO_TABLE;
        return `/login?error=${noTable ? "NoTable" : "NotSaved"}`;
      }
    },
    /** user는 막 로그인했을 때만 있다. 위에서 받은 우리 앱의 번호만 쿠키에 둔다. */
    jwt({ token, user }) {
      return user ? { sub: user.id } : token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      return session;
    },
  },
});
