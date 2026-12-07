import assert from "node:assert/strict";
import test from "node:test";
import { authenticateLocalOperator } from "./operator";

const token = "a".repeat(64);
const env = { NODE_ENV: "development", INSURAI_LOCAL_DEMO_ENABLED: "1", INSURAI_LOCAL_OPERATOR_TOKEN: token };

test("local operator requires an opted-in development process and exact credential", () => {
  assert.deepEqual(authenticateLocalOperator(`Bearer ${token}`, env), {
    organizationId: "00000000-0000-4000-8000-000000000001",
    agentId: "00000000-0000-4000-8000-000000000002", scope: { kind: "operator" },
  });
  for (const authorization of [null, "", `Bearer ${"b".repeat(64)}`, `Bearer ${token}x`, `Basic ${token}`, `bearer ${token}`]) assert.equal(authenticateLocalOperator(authorization, env), null);
  for (const settings of [{ ...env, NODE_ENV: "production" }, { ...env, NODE_ENV: "test" }, { ...env, INSURAI_LOCAL_DEMO_ENABLED: "0" }, { ...env, INSURAI_LOCAL_OPERATOR_TOKEN: "short" }, { ...env, INSURAI_LOCAL_OPERATOR_TOKEN: "g".repeat(64) }]) assert.equal(authenticateLocalOperator(`Bearer ${token}`, settings), null);
});
