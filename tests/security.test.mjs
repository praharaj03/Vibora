import assert from "node:assert/strict";
import test from "node:test";
import { ObjectId } from "mongodb";
import { assertOwner, id } from "../src/lib/server/social.ts";
import { ApiError } from "../src/lib/server/errors.ts";
import {
  escapeSearch,
  postInput,
  profileInput,
  likeInput,
} from "../src/lib/server/validation.ts";

test("object IDs reject malformed and injected filters", () => {
  assert.throws(() => id('{"$ne":null}'));
  assert.throws(() => id("not-an-id"));
  const value = new ObjectId().toHexString();
  assert.equal(id(value).toHexString(), value);
});

test("ownership checks compare BSON IDs and reject another user", () => {
  const value = new ObjectId();
  assert.doesNotThrow(() =>
    assertOwner(value, new ObjectId(value.toHexString()))
  );
  assert.throws(
    () => assertOwner(value, new ObjectId()),
    (error) => error instanceof ApiError && error.status === 403
  );
});

test("search escapes regex operators instead of executing them", () => {
  const pattern = new RegExp(escapeSearch("[Mongo].*"), "i");
  assert.ok(pattern.test("A [Mongo].* caption"));
  assert.ok(!pattern.test("A Mongo caption"));
});

test("post payloads cannot set creator identity or overwrite likes", () => {
  const parsed = postInput.parse({
    caption: "A valid caption",
    location: "India",
    tags: [],
    imageId: new ObjectId().toHexString(),
    creatorId: "someone-else",
    likes: ["spoofed"],
  });
  assert.ok(!("creatorId" in parsed));
  assert.ok(!("likes" in parsed));
  assert.ok(!postInput.safeParse({ ...parsed, caption: "x" }).success);
});

test("profile payloads cannot change Clerk identity, email, or username", () => {
  const parsed = profileInput.parse({
    name: "Vibora member",
    bio: "Hello",
    clerkId: "spoofed",
    email: "other@example.com",
    username: "someone",
  });
  assert.deepEqual(parsed, { name: "Vibora member", bio: "Hello" });
});

test("likes accept a single intended state rather than arbitrary user IDs", () => {
  assert.deepEqual(likeInput.parse({ liked: true, likes: ["spoofed"] }), {
    liked: true,
  });
  assert.ok(!likeInput.safeParse({ liked: "true" }).success);
});
