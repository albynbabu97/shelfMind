export type Days = Record<string, number>;
export function dayKey(d: Date) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}
export function shift(d: Date, offset: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12);
}
export function pagesAdded(previous: number, entered: number, saved: number) {
  // Completing a book may automatically populate its last page.
  return Math.max(0, Math.min(entered, saved) - previous);
}
export function stats(
  days: Days,
  today: Date,
  month = dayKey(today).slice(0, 7),
) {
  let best = 0,
    run = 0,
    last = "",
    pages = 0;
  const now = dayKey(today);
  for (const key of Object.keys(days).sort()) {
    if (key > now || !(days[key] > 0)) continue;
    if (key.startsWith(month + "-")) pages += days[key];
    run = last === dayKey(shift(new Date(key + "T12:00:00"), -1)) ? run + 1 : 1;
    best = Math.max(best, run);
    last = key;
  }
  return {
    best,
    pages,
    streak: last === now || last === dayKey(shift(today, -1)) ? run : 0,
  };
}
