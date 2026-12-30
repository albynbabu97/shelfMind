export function annual(
  days: Record<string, number>,
  books: {
    completedOn?: string;
    author?: string;
    genre?: string;
    rating?: number;
    title?: string;
  }[],
  year: number,
) {
  const entries = Object.entries(days)
    .filter(([key, n]) => key.startsWith(year + "-") && n > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  let pages = 0,
    run = 0,
    best = 0,
    last = -Infinity;
  const months = Array<number>(12).fill(0);
  for (const [key, n] of entries) {
    const date = Date.parse(key);
    run = date - last === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    pages += n;
    months[Number(key.slice(5, 7)) - 1] += n;
    last = date;
  }
  const completed = books.filter((b) => b.completedOn?.startsWith(year + "-"));
  function top(values: (string | undefined)[]) {
    const counts = new Map<string, number>();
    for (const value of values)
      if (value && value !== "Uncategorized")
        counts.set(value, (counts.get(value) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  }
  return {
    pages,
    active: entries.length,
    best,
    months,
    finished: completed.length,
    author: top(completed.map((b) => b.author)),
    genre: top(completed.map((b) => b.genre?.split(",")[0])),
    favorite: completed
      .filter((b) => b.rating)
      .sort((a, b) => b.rating! - a.rating!)[0]?.title,
  };
}
