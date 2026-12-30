import test from "node:test";
import assert from "node:assert/strict";
import { parseRelease, latest } from "../utils/releases.ts";
import { annual } from "../utils/wrapped.ts";
const hash = "a".repeat(64);
const item = {
  tag_name: "android-26-1",
  published_at: "2026-12-22",
  body: "<!-- shelfmind 32 " + hash + " -->\nNew notes",
  assets: [
    { name: "ShelfMind-arm64.apk", size: 123, digest: "sha256:" + hash },
  ],
};
test("updates compare installed Android version codes and preserve release notes", () => {
  const list = parseRelease(item);
  assert.equal(latest(list, 31).code, 32);
  assert.equal(latest(list, 32), undefined);
  assert.equal(latest(list, 33), undefined);
  assert.equal(list[0].notes, "New notes");
});
test("drafts, invalid tags, older formats, wrong checksums and other architectures cannot update", () => {
  for (const change of [
    { draft: true },
    { prerelease: true },
    { tag_name: "../foo" },
    { body: "notes" },
    { assets: [{ ...item.assets[0], digest: "sha256:bad" }] },
    { assets: [{ name: "debug.apk" }] },
  ]) {
    assert.equal(latest(parseRelease({ ...item, ...change }), 1), undefined);
  }
});
test("Wrapped includes leap days and excludes undated completions and other years", () => {
  const result = annual(
    { "2024-02-28": 2, "2024-02-29": 5, "2024-03-01": 1, "2025-02-02": 900 },
    [
      { title: "A", rating: 4, author: "R", completedOn: "2024-03-01" },
      { title: "B", rating: 5 },
      { completedOn: "2023-03-01" },
    ],
    2024,
  );
  assert.equal(result.best, 3);
  assert.equal(result.pages, 8);
  assert.equal(result.months[1], 7);
  assert.equal(result.favorite, "A");
  assert.equal(result.finished, 1);
});

test("rate limited API uses the independent release manifest", async () => {
  const { fetchReleases } = await import("../utils/releases.ts");
  const items = await fetchReleases(async (url, init) => {
    assert.match(init.headers["User-Agent"], /ShelfMind/);
    if (url.includes("api.github.com"))
      return new Response(null, { status: 403 });
    assert.ok(url.endsWith("/releases/latest/download/update.json"));
    return Response.json(item);
  });
  assert.equal(latest(items, 11).code, 32);
});
test("no valid fallback reports a rate limit", async () => {
  const { fetchReleases } = await import("../utils/releases.ts");
  await assert.rejects(
    fetchReleases(async () => new Response(null, { status: 429 })),
    /limited/,
  );
});
test("private release lookup uses GitHub API and preserves the APK asset ID", async () => {
  const { fetchReleases } = await import("../utils/releases.ts");
  const data = await fetchReleases(async (url, opts) => {
    assert.equal(opts.headers.Authorization, "Bearer test");
    return Response.json([
      { ...item, assets: [{ ...item.assets[0], id: 1234 }] },
    ]);
  }, "test");
  assert.equal(data[0].assetId, 1234);
  await assert.rejects(
    fetchReleases(async () => new Response(null, { status: 404 })),
    /private/,
  );
});
