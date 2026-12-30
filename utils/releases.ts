export const repo = "albynbabu97/shelfMind";
export const highlights =
  "Create shareable quote cards and a personal Wrapped recap. Switch between system, light and dark themes, add Android widgets, and check for verified APK updates in the new Profile.";
export type Release = {
  tag: string;
  date: string;
  notes: string;
  code?: number;
  hash?: string;
  size?: number;
  assetId?: number;
};
export const archive: Release[] = [
  { tag: "android-29-1", date: "2026-12-30", notes: highlights, code: 11 },
  {
    tag: "android-25-1",
    date: "2026-12-17",
    notes:
      "Violet launcher icon, splash screen and web favicon with Android themed icon support.",
  },
  {
    tag: "android-23-1",
    date: "2026-12-17",
    notes:
      "Profile photos, two-book previews, shelf navigation fixes and clearer reminder controls. Android releases now target ARM64.",
  },
  {
    tag: "android-21-1",
    date: "2026-12-17",
    notes:
      "New Home, Explore and Shelves layouts, reading streaks, a 16-week activity heatmap, monthly totals and optional 8 PM reminders.",
  },
  {
    tag: "android-18-1",
    date: "2026-12-17",
    notes:
      "Expanded book editing, cover photos, reading progress and lending tools. Smaller signed APKs with checksum verification.",
  },
  {
    tag: "build-2",
    date: "2026-06-19",
    notes:
      "Early Android release of ShelfMind. Library and account management.",
  },
];
type Payload = {
  tag_name: string;
  published_at: string;
  body: string | null;
  assets: { id?: number; name: string; size: number; digest?: string }[];
  draft: boolean;
  prerelease: boolean;
};
export function parseRelease(r: Payload): Release[] {
  if (r.draft || r.prerelease || !r.tag_name || !r.published_at) return [];
  const body = r.body ?? "";
  const asset = r.assets.find((a) => a.name === "ShelfMind-arm64.apk");
  const marker = body.match(/<!-- shelfmind (\d+) ([a-f0-9]{64}) -->/);
  const notes = body.replace(/<!--.*?-->/g, "").trim();
  const old = archive.find((a) => a.tag === r.tag_name);
  const item: Release = {
    tag: r.tag_name,
    date: r.published_at.slice(0, 10),
    notes:
      [old?.notes, notes].filter(Boolean).join("\n\n") ||
      "No release notes provided.",
  };
  if (
    asset &&
    marker &&
    /^android-\d+-\d+$/.test(r.tag_name) &&
    (!asset.digest || asset.digest === "sha256:" + marker[2])
  ) {
    item.code = Number(marker[1]);
    item.hash = marker[2];
    item.size = asset.size;
    item.assetId = asset.id;
  }
  return [item];
}
export function latest(items: Release[], installed: number) {
  return items
    .filter((r) => r.hash && r.code && r.code > installed)
    .sort((a, b) => b.code! - a.code!)[0];
}

export async function fetchReleases(
  request: typeof fetch = fetch,
  token?: string | null,
) {
  async function read(url: string) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await request(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "ShelfMind-Android/1.1.1",
          Accept: "application/json",
          "Cache-Control": "no-cache",
          ...(token && url.startsWith("https://api.github.com/")
            ? { Authorization: "Bearer " + token }
            : {}),
        },
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  try {
    const list: Release[] = [];
    for (let page = 1; ; page++) {
      const data = await read(
        "https://api.github.com/repos/" +
          repo +
          "/releases?per_page=100&page=" +
          page,
      );
      if (!Array.isArray(data)) throw Error("Unexpected response");
      list.push(...data.flatMap(parseRelease));
      if (data.length < 100) break;
    }
    if (!list.length) throw Error("Empty release history");
    return list;
  } catch (error) {
    if (error instanceof Error && /^HTTP (401|404)$/.test(error.message))
      throw Error(
        token
          ? "GitHub denied access. Check token expiry and read access to ShelfMind."
          : "This repository is private. Connect GitHub below or sign in through your browser.",
      );
    // A release asset is served independently of GitHub's public API quota.
    try {
      const payload = await read(
        "https://github.com/" + repo + "/releases/latest/download/update.json",
      );
      const fallback = parseRelease(payload);
      if (!fallback[0]?.hash || !fallback[0].code) throw Error();
      return fallback;
    } catch {
      const message = error instanceof Error ? error.message : "";
      if (/HTTP (403|429)/.test(message))
        throw Error("GitHub limited this request. Try again later.");
      throw Error(
        "Couldn’t check releases" +
          (/^HTTP \d+$/.test(message) ? " (" + message + ")" : "") +
          ". Check your connection or open GitHub.",
      );
    }
  }
}
