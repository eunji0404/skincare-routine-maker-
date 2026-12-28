import assert from "node:assert/strict";
import { test } from "node:test";
import { loginProblem, readyProviders } from "./login.ts";

const ids = (env: Record<string, string>) => readyProviders(env).map(({ id }) => id);

test("ID와 Secret이 둘 다 있는 로그인만 켠다", () => {
  assert.deepEqual(
    ids({
      AUTH_SECRET: "s",
      AUTH_NAVER_ID: "a",
      AUTH_NAVER_SECRET: "b",
      AUTH_KAKAO_ID: "a",
      AUTH_GOOGLE_ID: "a",
      AUTH_GOOGLE_SECRET: "",
    }),
    ["naver"],
  );
});

test("AUTH_SECRET이 없으면 소셜 로그인을 켜지 않는다", () => {
  assert.deepEqual(ids({ AUTH_KAKAO_ID: "a", AUTH_KAKAO_SECRET: "b" }), []);
});

test("오류가 없으면 안내 문구도 없다", () => {
  assert.equal(loginProblem(undefined), null);
  assert.match(loginProblem("AccessDenied") ?? "", /다시/);
});

test("표가 없을 때와 키가 틀렸을 때를 구분해서 알린다", () => {
  assert.match(loginProblem("NoTable") ?? "", /schema\.sql/);
  assert.match(loginProblem("Configuration") ?? "", /키/);
});
