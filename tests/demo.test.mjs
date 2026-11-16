import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { demoBios, demoPosts } from "../scripts/demo-data.ts";

test("every demo profile has an individual bio", () => {
  assert.equal(demoBios.length, 50);
  assert.equal(new Set(demoBios.map((bio) => bio.toLowerCase())).size, 50);
  assert.ok(demoBios.every((bio) => bio.length > 40 && bio.length <= 500));
});

test("all 100 demo posts have distinct captions and every attachment is different", () => {
  assert.equal(demoPosts.length, 100);
  assert.equal(
    new Set(demoPosts.map((post) => post.caption.toLowerCase())).size,
    100
  );
  const media = demoPosts.filter((post) => post.url);
  assert.equal(media.length, 92);
  assert.equal(new Set(media.map((post) => post.url)).size, 92);
  assert.equal(demoPosts.filter((post) => post.type === "text").length, 8);
  assert.equal(demoPosts.filter((post) => post.type === "video").length, 4);
  assert.ok(demoPosts.every((post) => post.caption.length <= 2200));
});

test("photo posts use distinct, credited catalog images", () => {
  const catalog = JSON.parse(
    readFileSync(
      new URL("../scripts/demo-photos.json", import.meta.url),
      "utf8"
    )
  );
  const photos = demoPosts.filter((post) => post.type === "image");
  assert.equal(photos.length, 88);
  assert.equal(new Set(photos.map((post) => post.photoId)).size, 88);
  for (const post of photos) {
    const credit = catalog.find((photo) => photo.id === post.photoId);
    assert.ok(credit?.author);
    assert.match(credit.sourceUrl, /^https:\/\/unsplash\.com\/photos\//);
    assert.equal(new URL(post.url).hostname, "picsum.photos");
  }
});
