import assert from "node:assert/strict";
import test from "node:test";
import { readingProgress, searchExcerpt, shareText } from "../utils/reading.ts";

test("unknown totals show saved progress without a made-up percentage", () => {
  assert.deepEqual(readingProgress({ currentPage: 22 }), {
    page: 22,
    total: 0,
    remaining: null,
    percent: null,
  });
});

test("a final unread page still counts, even when rounding would give 100%", () => {
  const book = Object.freeze({ currentPage: 499, pageCount: 500 });
  assert.deepEqual(readingProgress(book), {
    page: 499,
    total: 500,
    remaining: 1,
    percent: 99,
  });
  assert.equal(readingProgress({ ...book, shelf: "Completed" }).page, 500);
  assert.equal(readingProgress({ shelf: "Completed" }).percent, 100);
});

test("invalid legacy progress stays within the track", () => {
  assert.equal(
    readingProgress({ currentPage: 300, pageCount: 200 }).percent,
    100,
  );
  assert.equal(readingProgress({ currentPage: -4, pageCount: 200 }).page, 0);
});

const book = {
  title: "Nightfall",
  author: "R. West",
  about: "Private notes",
  quotes: "First line\nA silver moon",
};
test("Explore finds the matching line and omits unrelated notes", () => {
  assert.equal(searchExcerpt(book, " SILVER "), "Quote · A silver moon");
  assert.equal(searchExcerpt(book, "notes"), "Note · Private notes");
  assert.equal(searchExcerpt(book, "west"), "");
  assert.equal(searchExcerpt(book, "missing"), null);
});

test("sharing includes only the selected quote and attribution", () => {
  assert.equal(
    shareText(book, " A silver moon "),
    "“A silver moon”\n\nNightfall — R. West",
  );
  assert.equal(shareText(book), "Nightfall — R. West");
});
