// Reading status shelves — stored on book.shelf
export const READING_SHELVES = [
  'Reading',
  'Want to Read',
  'Completed',
  'DNF',
] as const;

export type ReadingShelf = (typeof READING_SHELVES)[number];

// Virtual shelf — filtered by book.isFavorite, not stored on book.shelf
export const FAVORITES_SHELF = 'Favorites';

type BookShelfFields = {
  shelf?: string;
  isFavorite?: boolean;
};

// Legacy books may have shelf === 'Favorites' from the old single-field model
export function isBookFavorite(book: BookShelfFields): boolean {
  return book.isFavorite === true || book.shelf === FAVORITES_SHELF;
}

export function getBookShelf(book: BookShelfFields): string {
  if (book.shelf === FAVORITES_SHELF) return 'Reading';
  return book.shelf || 'Reading';
}

export function getBooksForShelf<T extends BookShelfFields>(
  books: T[],
  shelfName: string,
): T[] {
  if (shelfName === 'All books') return books;
  if (shelfName === FAVORITES_SHELF) {
    return books.filter(isBookFavorite);
  }
  return books.filter((book) => getBookShelf(book) === shelfName);
}

export function getShelfCount<T extends BookShelfFields>(
  books: T[],
  shelfName: string,
): number {
  return getBooksForShelf(books, shelfName).length;
}
