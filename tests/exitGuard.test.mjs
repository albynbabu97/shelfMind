import assert from "node:assert/strict";
import test from "node:test";
import { createExitGuard } from "../utils/exitGuard.ts";

test("exit requires two consecutive presses within two seconds", () => {
  const exit = createExitGuard();
  assert.equal(exit(0), false);
  assert.equal(exit(2001), false);
  assert.equal(exit(4001), true);
  assert.equal(exit(4100), false);
});

test("a new focus session does not inherit the previous back press", () => {
  const first = createExitGuard();
  assert.equal(first(600), false);
  const next = createExitGuard();
  assert.equal(next(700), false);
  assert.equal(next(880), true);
});
