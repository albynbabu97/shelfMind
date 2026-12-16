import test from "node:test";
import assert from "node:assert/strict";
import {
  activeLoans,
  calendarDate,
  localDay,
  dueLabel,
  loanError,
} from "../utils/loans.ts";

const today = "2026-07-16";
const loan = { borrower: "Alex", lentOn: "2026-07-02" };

test("calendar dates survive time zone and daylight saving boundaries", () => {
  for (const day of ["2026-03-08", "2026-11-01", "2024-02-29"])
    assert.equal(localDay(calendarDate(day)), day);
});
test("past loans and optional return dates are allowed", () => {
  assert.equal(loanError(loan, today), undefined);
  assert.equal(loanError({ ...loan, dueOn: "2026-07-03" }, today), undefined);
  for (const edit of [
    { borrower: " " },
    { lentOn: "2026-07-17" },
    { lentOn: "2026-02-29" },
    { dueOn: "2026-07-01" },
    { dueOn: "2026-09-31" },
  ])
    assert.ok(loanError({ ...loan, ...edit }, today));
});
test("due labels change at calendar day boundaries", () => {
  assert.equal(dueLabel(loan, today), "");
  assert.equal(dueLabel({ ...loan, dueOn: today }, today), "Due today");
  assert.match(dueLabel({ ...loan, dueOn: "2026-07-15" }, today), /^Overdue/);
  assert.match(dueLabel({ ...loan, dueOn: "2026-07-17" }, today), /^Due /);
});
test("the bell orders loans by deadline without changing the library", () => {
  const books = Object.freeze([
    { id: 1, loan },
    { id: 2 },
    { id: 3, loan: { ...loan, dueOn: today } },
    { id: 4, loan: { ...loan, dueOn: "2026-07-04" } },
  ]);
  assert.deepEqual(
    activeLoans(books).map((b) => b.id),
    [4, 3, 1],
  );
});
