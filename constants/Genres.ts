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

// Map API category strings to the closest dropdown option
export function mapToGenre(raw: string): string {
  if (!raw) return '';

  const normalized = raw.toLowerCase();
  const match = GENRES.find((genre) => {
    const genreLower = genre.toLowerCase();
    return normalized.includes(genreLower) || genreLower.includes(normalized);
  });

  return match ?? '';
}
