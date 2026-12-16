export const emptyBook = {
  title: "",
  author: "",
  isbn: "",
  coverImage: "",
  pageCount: "",
  currentPage: "",
  shelf: "Reading",
  isFavorite: false,
  genre: "",
  rating: 0,
  about: "",
  quotes: "",
};

export type BookForm = typeof emptyBook;

export function pageError(current: string, total: string) {
  if (
    ![current, total].every(
      (value) =>
        /^\d*$/.test(value.trim()) && Number.isSafeInteger(Number(value)),
    )
  ) {
    return "Enter whole page numbers of zero or more.";
  }
  if (Number(total) && Number(current) > Number(total)) {
    return "Current page cannot exceed total pages.";
  }
}

export function prepareBook(form: BookForm) {
  const title = form.title.trim();
  const author = form.author.trim();
  if (!title || !author) return { error: "Enter a title and author." };
  const pageCount = Number(form.pageCount);
  const current =
    form.shelf === "Completed" && pageCount > 0
      ? form.pageCount
      : form.currentPage;
  const error = pageError(current, form.pageCount);
  if (error) return { error };
  return {
    book: {
      ...form,
      title,
      author,
      pageCount,
      currentPage: Number(current),
      isbn: form.isbn.replace(/[\s-]/g, "").toUpperCase(),
      genre: form.genre.trim() || "Uncategorized",
      coverImage: form.coverImage.trim(),
    },
  };
}
