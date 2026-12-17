import test from "node:test";
import assert from "node:assert/strict";
import { getBooksForShelf } from "../constants/Shelves.ts";

test("All books keeps every shelf in library order, including legacy favorites", () => {
  const books = [
    { shelf: "Completed" },
    { shelf: "Favorites" },
    { shelf: "DNF" },
    { shelf: "Reading" },
  ];
  assert.deepEqual(getBooksForShelf(books, "All books"), books);
  assert.deepEqual(getBooksForShelf(books, "Reading"), [books[1], books[3]]);
  assert.deepEqual(getBooksForShelf(books, "Completed"), [books[0]]);
});
