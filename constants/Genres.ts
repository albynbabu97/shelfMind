export const GENRES = [
  'Fiction',
  'Non-Fiction',
  'Sci-Fi',
  'Fantasy',
  'Mystery',
  'Thriller',
  'Romance',
  'Historical',
  'Biography',
  'Self-Help',
  'Business',
  'Philosophy',
  'Science',
  'Poetry',
  'Classic',
  'Young Adult',
  'Horror',
  'Memoir',
  'History',
  'True Crime',
] as const;

// Prefer specific subjects over broad API prefixes such as "Fiction / ...".
export function mapToGenre(raw: string): string {
  const subject = raw.toLowerCase().trim();
  if (/\b(science fiction|sci[ -]?fi)\b/.test(subject)) return 'Sci-Fi';
  if (/\bnon[ -]?fiction\b/.test(subject)) return 'Non-Fiction';

  const match = GENRES.find(genre =>
    genre !== 'Fiction' && subject.includes(genre.toLowerCase())
  );
  return match ?? (/\bfiction\b/.test(subject) ? 'Fiction' : '');
}
