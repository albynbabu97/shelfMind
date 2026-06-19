import { mapToGenre } from '../constants/Genres';

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200';

function openLibraryCoverUrl(isbn: string): string {
  return `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`;
}

export type IsbnLookupResult = {
  success: boolean;
  message?: string;
  title?: string;
  author?: string;
  cover?: string;
  pageCount?: string;
  genre?: string;
};

/**
 * Dual-Engine Fallback Lookup — Google Books first, then Open Library.
 * Mirrors the Apps Script logic but uses current Open Library endpoints
 * (the legacy /api/books route no longer returns JSON).
 */
export async function lookupISBN(isbn: string): Promise<IsbnLookupResult> {
  const cleanIsbn = isbn.replace(/[^0-9X]/gi, '');
  if (!cleanIsbn) {
    return { success: false, message: 'Invalid ISBN format sequence.' };
  }

  // ENGINE LAYER 1: Google Books API
  try {
    const googleUrl = `https://www.googleapis.com/books/v1/volumes?q=isbn:${cleanIsbn}`;
    const res = await fetch(googleUrl);
    if (res.status === 200) {
      const json = await res.json();
      if (json.totalItems > 0 && json.items?.[0]) {
        const info = json.items[0].volumeInfo;
        let img = info.imageLinks
          ? info.imageLinks.thumbnail || info.imageLinks.smallThumbnail
          : '';
        if (img) img = img.replace('http://', 'https://');

        return {
          success: true,
          title: info.title || 'Untitled',
          author: info.authors ? info.authors.join(', ') : 'Unknown Author',
          cover: img || DEFAULT_COVER,
          pageCount: info.pageCount ? String(info.pageCount) : '',
          genre: mapToGenre(info.categories?.[0] ?? ''),
        };
      }
    }
  } catch {
    // Cascade to Open Library
  }

  // ENGINE LAYER 2a: Open Library volumes brief API (replaces deprecated /api/books)
  try {
    const olUrl = `https://openlibrary.org/api/volumes/brief/isbn/${cleanIsbn}.json`;
    const resOL = await fetch(olUrl);
    if (resOL.status === 200) {
      const jsonOL = await resOL.json();
      const records = jsonOL.records;
      if (records && typeof records === 'object') {
        const record = Object.values(records)[0] as {
          data?: {
            title?: string;
            authors?: { name: string }[];
            number_of_pages?: number;
          };
          cover?: { medium?: string; large?: string; small?: string };
        };

        if (record?.data) {
          const { data } = record;
          const author =
            data.authors?.map((a) => a.name).join(', ') || 'Unknown Author';
          const cover =
            record.cover?.medium ||
            record.cover?.large ||
            record.cover?.small ||
            openLibraryCoverUrl(cleanIsbn);

          return {
            success: true,
            title: data.title || 'Untitled',
            author,
            cover,
            pageCount: data.number_of_pages
              ? String(data.number_of_pages)
              : '',
            genre: '',
          };
        }
      }
    }
  } catch {
    // Cascade to search API
  }

  // ENGINE LAYER 2b: Open Library search API (extra fallback)
  try {
    const searchUrl = `https://openlibrary.org/search.json?q=isbn:${cleanIsbn}&limit=1`;
    const resSearch = await fetch(searchUrl);
    if (resSearch.ok) {
      const json = await resSearch.json();
      if (json.numFound > 0 && json.docs?.[0]) {
        const doc = json.docs[0];
        const cover = doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
          : DEFAULT_COVER;

        return {
          success: true,
          title: doc.title || 'Untitled',
          author: doc.author_name?.join(', ') || 'Unknown Author',
          cover,
          pageCount: doc.number_of_pages_median
            ? String(doc.number_of_pages_median)
            : '',
          genre: mapToGenre(doc.subject?.[0] ?? ''),
        };
      }
    }
  } catch {
    // All engines exhausted
  }

  return {
    success: false,
    message:
      "We couldn't find this book in our databases. Try entering the details manually.",
  };
}
