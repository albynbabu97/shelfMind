import test from "node:test";
import assert from "node:assert/strict";
import { dayKey, stats, pagesAdded } from "../utils/activity.ts";
test("local days cross year boundaries and expire after a missed day", () => {
  const days = { "2025-12-31": 5, "2026-01-01": 7, "2026-01-04": 3 };
  assert.deepEqual(stats(days, new Date(2026, 0, 2)), {
    best: 2,
    streak: 2,
    pages: 7,
  });
  assert.equal(stats(days, new Date(2026, 0, 3)).streak, 0);
  assert.deepEqual(stats(days, new Date(2026, 0, 4), "2025-12"), {
    best: 2,
    streak: 1,
    pages: 5,
  });
  assert.equal(dayKey(new Date(2026, 0, 1, 23)), "2026-01-01");
});
test("only entered increases count, including multiple edits in one day", () => {
  const pages = pagesAdded(10, 20, 20) + pagesAdded(20, 25, 25);
  assert.equal(pagesAdded(25, 25, 500), 0);
  assert.equal(pagesAdded(25, 12, 12), 0);
  assert.deepEqual(stats({ "2024-02-29": pages }, new Date(2024, 1, 29)), {
    best: 1,
    streak: 1,
    pages: 15,
  });
});
