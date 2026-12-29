import assert from "node:assert/strict";
import test from "node:test";
import { orbImageOf } from "./orb.ts";

test("고른 상태가 없으면 null을 돌려준다", () => {
  assert.equal(orbImageOf([]), null);
});

test("하나만 고르면 해당 구슬 그림을 돌려준다", () => {
  assert.equal(orbImageOf(["괜찮음"]), "/orbs/good.webp");
  assert.equal(orbImageOf(["건조"]), "/orbs/dry.webp");
  assert.equal(orbImageOf(["트러블"]), "/orbs/spot.webp");
});

test("두 상태를 고르면 순서와 상관없이 합쳐진 구슬 그림을 돌려준다", () => {
  assert.equal(orbImageOf(["건조", "트러블"]), "/orbs/dry-spot.webp");
  assert.equal(orbImageOf(["트러블", "건조"]), "/orbs/dry-spot.webp");
  assert.equal(orbImageOf(["예민", "건조"]), "/orbs/dry-red.webp");
  assert.equal(orbImageOf(["번들거림", "트러블"]), "/orbs/oily-spot.webp");
});
