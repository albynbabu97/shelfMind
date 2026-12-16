type Progress = { currentPage?: number; pageCount?: number; shelf?: string };

function pages(value: unknown) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function readingProgress(book: Progress) {
  const total = pages(book.pageCount);
  const completed = book.shelf === "Completed";
  const saved = pages(book.currentPage);
  const page = total ? (completed ? total : Math.min(saved, total)) : saved;
  const remaining = completed ? 0 : total ? total - page : null;
  // Reserve 100% for books that have actually reached the end.
  const percent =
    remaining === 0
      ? 100
      : total
        ? Math.min(99, Math.round((page / total) * 100))
        : null;
  return { page, total, remaining, percent };
}

type SearchBook = {
  title: string;
  author: string;
  quotes?: string;
  about?: string;
};

// Return an empty excerpt for a title/author match and null for no match.
export function searchExcerpt(book: SearchBook, query: string) {
  const term = query.trim().toLowerCase();
  if (
    !term ||
    [book.title, book.author].some((text) => text?.toLowerCase().includes(term))
  )
    return "";
  for (const [label, text] of [
    ["Quote", book.quotes],
    ["Note", book.about],
  ] as const) {
    if (!text) continue;
    for (const line of text.split("\n")) {
      const index = line.toLowerCase().indexOf(term);
      if (index < 0) continue;
      const start = Math.max(0, index - 20);
      const end = index + term.length + 52;
      return (
        label +
        " · " +
        (start ? "…" : "") +
        line.slice(start, end).trim() +
        (end < line.length ? "…" : "")
      );
    }
  }
  return null;
}

export function shareText(
  book: Pick<SearchBook, "title" | "author">,
  quote?: string,
) {
  const attribution = book.title + " — " + book.author;
  return quote ? "“" + quote.trim() + "”\n\n" + attribution : attribution;
}
