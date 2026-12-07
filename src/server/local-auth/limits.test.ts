import assert from "node:assert/strict";
import test from "node:test";
import { DemoLimits } from "./limits";

test("request and provider limits are bounded and safe on repeated releases", () => {
  let now = 1;
  const limits = new DemoLimits(() => now, 2, 2);
  assert.equal(limits.allowRequest(), true);
  assert.equal(limits.allowRequest(), true);
  assert.equal(limits.allowRequest(), false);
  now += 60_000;
  assert.equal(limits.allowRequest(), true);
  const first = limits.beginProviderCall();
  assert.ok(first);
  assert.equal(limits.beginProviderCall(), null);
  first();
  const second = limits.beginProviderCall();
  assert.ok(second);
  first();
  assert.equal(limits.beginProviderCall(), null);
  second();
  assert.equal(limits.beginProviderCall(), null);
});
