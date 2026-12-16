import test from "node:test";
import assert from "node:assert/strict";
import { emptyBook, prepareBook, pageError } from "../utils/bookForm.ts";
import { mapToGenre } from "../constants/Genres.ts";

const draft = { ...emptyBook, title: " Dune ", author: "Frank Herbert" };

test("saving preserves optional details and normalizes fields", () => {
  const form = {
    ...draft,
    rating: 4,
    genre: " Space opera ",
    isFavorite: true,
    quotes: "first\nsecond",
    about: "notes",
    isbn: "0-12345678-x",
    currentPage: "25",
    pageCount: "300",
    coverImage: "https://example.com/book.jpg",
  };
  assert.deepEqual(prepareBook(form).book, {
    ...form,
    title: "Dune",
    genre: "Space opera",
    isbn: "012345678X",
    currentPage: 25,
    pageCount: 300,
  });
});

test("required fields and page limits", () => {
  for (const key of ["title", "author"])
    assert.ok(prepareBook({ ...draft, [key]: " " }).error);
  for (const value of ["-1", "2.5", "3x", "101"])
    assert.ok(pageError(value, "100"));
  assert.ok(pageError("1", "-1"));
  assert.equal(pageError("5", ""), undefined);
  assert.equal(pageError("100", "100"), undefined);
});

test("completed books use the final page when known", () => {
  const form = { ...draft, shelf: "Completed", currentPage: "10" };
  assert.equal(
    prepareBook({ ...form, pageCount: "200" }).book.currentPage,
    200,
  );
  assert.equal(prepareBook(form).book.currentPage, 10);
});

test("ISBN categories distinguish fiction and specific genres", () => {
  assert.equal(mapToGenre("Nonfiction"), "Non-Fiction");
  assert.equal(mapToGenre("Science Fiction"), "Sci-Fi");
  assert.equal(mapToGenre("Fiction / Mystery"), "Mystery");
});

test("a custom photo survives edits and can be removed", () => {
  const coverImage = "data:image/jpeg;base64,/9j/2Q==";
  const saved = prepareBook({ ...draft, coverImage }).book;
  assert.equal(saved.coverImage, coverImage);
  const edit = { ...draft, coverImage: saved.coverImage, rating: 5 };
  assert.equal(prepareBook(edit).book.coverImage, coverImage);
  assert.equal(prepareBook({ ...edit, coverImage: "" }).book.coverImage, "");
});
