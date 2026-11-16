import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { MongoClient, ObjectId, BSON } from "mongodb";
import { SocialStore } from "../src/lib/server/social.ts";
import { ApiError } from "../src/lib/server/errors.ts";
const status = (code) => (error) =>
  error instanceof ApiError && error.status === code;
test(
  "MongoDB social flows in an isolated temporary database",
  { skip: !process.env.MONGODB_URI },
  async (t) => {
    const client = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      appName: "Vibora integration tests",
    });
    const name = "vibora_test_" + randomBytes(12).toString("hex");
    assert.match(name, /^vibora_test_[a-f\d]{24}$/);
    assert.notEqual(name, process.env.MONGODB_DB_NAME || "vibora");
    let db;
    try {
      await client.connect();
      db = client.db(name);
      const store = new SocialStore(db);
      const identity = {
        id: "clerk_test_first",
        name: "First member",
        username: null,
        email: "first@vibora.test",
        imageUrl: "https://example.com/avatar.png",
      };
      let first, second, third, post, mediaId, comment, save;
      await t.test(
        "concurrent Clerk provisioning produces exactly one profile",
        async () => {
          const users = await Promise.all(
            Array.from({ length: 4 }, () => store.ensureUser(identity))
          );
          first = users[0];
          second = await store.ensureUser({
            ...identity,
            id: "clerk_test_second",
            username: first.username,
            name: "Second member",
            email: "second@vibora.test",
          });
          third = await store.ensureUser({
            ...identity,
            id: "clerk_test_third",
            email: "third@vibora.test",
          });
          assert.ok(users.every((u) => u._id.equals(first._id)));
          assert.notEqual(first.username, second.username);
          assert.equal(await store.users.countDocuments(), 3);
        }
      );
      await t.test(
        "media reservations enforce size, type and ownership without storing bytes",
        async () => {
          const pending = await store.prepareMedia(first._id, {
            contentType: "image/webp",
            size: 1024,
            purpose: "post",
          });
          mediaId = pending.$id;
          const row = await store.media.findOne({ _id: new ObjectId(mediaId) });
          assert.equal(row.status, "pending");
          assert.ok(!("data" in row));
          assert.ok(
            row.pathname.startsWith("users/" + first._id.toHexString() + "/")
          );
          await assert.rejects(
            store.createPost(first._id, {
              caption: "Pending",
              location: "",
              tags: [],
              imageId: mediaId,
            }),
            status(404)
          );
          await store.media.updateOne(
            { _id: row._id },
            {
              $set: {
                status: "ready",
                provider: "external",
                url: "https://example.com/photo.webp",
              },
            }
          );
          await assert.rejects(
            store.createPost(second._id, {
              caption: "Wrong owner",
              location: "",
              tags: [],
              imageId: mediaId,
            }),
            status(403)
          );
          await assert.rejects(
            store.prepareMedia(first._id, {
              contentType: "image/png",
              size: 11 * 1024 * 1024,
              purpose: "post",
            }),
            status(413)
          );
          await assert.rejects(
            store.prepareMedia(first._id, {
              contentType: "video/mp4",
              size: 1024,
              purpose: "avatar",
            }),
            status(400)
          );
        }
      );
      await t.test(
        "compact posts reference media and cannot impersonate an author",
        async () => {
          post = await store.createPost(first._id, {
            caption: "First [Mongo] moment",
            location: "India",
            tags: ["vibora", "vibora"],
            imageId: mediaId,
            creatorId: second._id,
          });
          assert.equal(post.creator.$id, first._id.toHexString());
          assert.equal(post.imageUrl, "https://example.com/photo.webp");
          assert.deepEqual(post.tags, ["vibora"]);
          const row = await store.posts.findOne({
            _id: new ObjectId(post.$id),
          });
          assert.ok(row.mediaId instanceof ObjectId);
          assert.ok(!("likes" in row));
          assert.ok(!("imageUrl" in row));
          assert.ok(BSON.calculateObjectSize(row) < 1024);
          await assert.rejects(
            store.removeUnusedMedia(mediaId, first._id, true),
            status(409)
          );
        }
      );
      await t.test("post and profile changes enforce ownership", async () => {
        await assert.rejects(
          store.updatePost(second._id, post.$id, {
            caption: "Changed",
            location: "",
            tags: [],
            imageId: mediaId,
          }),
          status(403)
        );
        await assert.rejects(
          store.deletePost(second._id, post.$id),
          status(403)
        );
        await assert.rejects(
          store.updateProfile(second._id, first._id.toHexString(), {
            name: "Spoofed",
            bio: "",
          }),
          status(403)
        );
        const updated = await store.updatePost(first._id, post.$id, {
          caption: "First [Mongo] moment",
          location: "Delhi",
          tags: ["vibora"],
          imageId: mediaId,
        });
        assert.equal(updated.location, "Delhi");
      });
      await t.test(
        "concurrent likes remain idempotent and return viewer-specific state",
        async () => {
          await Promise.all([
            store.setLike(first._id, post.$id, true),
            store.setLike(second._id, post.$id, true),
            store.setLike(second._id, post.$id, true),
          ]);
          assert.equal((await store.getPost(post.$id)).likeCount, 2);
          assert.equal(
            (await store.getPost(post.$id, second._id)).isLiked,
            true
          );
          assert.equal(
            (await store.getPost(post.$id, third._id)).isLiked,
            false
          );
          await store.setLike(first._id, post.$id, false);
          assert.equal((await store.getPost(post.$id)).likeCount, 1);
        }
      );
      await t.test(
        "follows update exact counts, lists, and the following feed",
        async () => {
          await Promise.all([
            store.setFollow(second._id, first._id.toHexString(), true),
            store.setFollow(second._id, first._id.toHexString(), true),
          ]);
          let p = await store.getProfile(first._id.toHexString(), second._id);
          assert.equal(p.followerCount, 1);
          assert.equal(p.isFollowing, true);
          assert.equal(
            (
              await store.listConnections(
                first._id.toHexString(),
                "followers",
                first._id
              )
            ).documents[0].$id,
            second._id.toHexString()
          );
          assert.equal(
            (await store.listPosts({ following: true }, second._id)).documents
              .length,
            1
          );
          assert.equal(
            (await store.listPosts({ following: true }, third._id)).documents
              .length,
            0
          );
          await assert.rejects(
            store.setFollow(first._id, first._id.toHexString(), true),
            status(400)
          );
          await store.setFollow(second._id, first._id.toHexString(), false);
          p = await store.getProfile(first._id.toHexString(), second._id);
          assert.equal(p.followerCount, 0);
          assert.equal(p.isFollowing, false);
        }
      );
      await t.test(
        "comments can be removed by their author or the post owner",
        async () => {
          comment = await store.addComment(
            second._id,
            post.$id,
            "A thoughtful reply"
          );
          assert.equal(comment.author.$id, second._id.toHexString());
          assert.equal((await store.getPost(post.$id)).commentCount, 1);
          assert.equal(
            (await store.listComments(post.$id, third._id)).documents[0]
              .canDelete,
            false
          );
          await assert.rejects(
            store.deleteComment(third._id, comment.$id),
            status(403)
          );
          await store.deleteComment(first._id, comment.$id);
          assert.equal((await store.getPost(post.$id)).commentCount, 0);
          comment = await store.addComment(
            second._id,
            post.$id,
            "Another reply"
          );
          await store.deleteComment(second._id, comment.$id);
          for (let i = 0; i < 23; i++)
            await store.addComment(second._id, post.$id, "Comment " + i);
          const page = await store.listComments(post.$id, first._id),
            next = await store.listComments(
              post.$id,
              first._id,
              page.nextCursor
            );
          assert.equal(page.documents.length, 20);
          assert.equal(next.documents.length, 3);
          assert.equal(
            new Set([...page.documents, ...next.documents].map((c) => c.$id))
              .size,
            23
          );
        }
      );
      await t.test("shares count unique sharing members", async () => {
        await Promise.all([
          store.sharePost(first._id, post.$id),
          store.sharePost(second._id, post.$id),
          store.sharePost(second._id, post.$id),
        ]);
        assert.equal((await store.getPost(post.$id)).shareCount, 2);
      });
      await t.test(
        "saves, likes, email and Clerk identity remain private",
        async () => {
          save = await store.savePost(first._id, post.$id);
          assert.equal(
            (await store.savePost(first._id, post.$id)).$id,
            save.$id
          );
          await assert.rejects(
            store.deleteSave(second._id, save.$id),
            status(404)
          );
          const own = await store.getProfile(
              first._id.toHexString(),
              first._id
            ),
            other = await store.getProfile(first._id.toHexString(), second._id);
          assert.equal(own.save.length, 1);
          assert.equal(own.email, identity.email);
          assert.deepEqual(other.save, []);
          assert.deepEqual(other.liked, []);
          assert.equal(other.email, "");
          const publicPost = await store.getPost(post.$id);
          assert.ok(!JSON.stringify(publicPost).includes(identity.email));
          assert.ok(!JSON.stringify(publicPost).includes("clerkId"));
          assert.equal(
            (await store.getPost(post.$id, first._id)).isSaved,
            true
          );
          await store.unsavePost(first._id, post.$id);
          assert.equal(
            (await store.getPost(post.$id, first._id)).isSaved,
            false
          );
          save = await store.savePost(first._id, post.$id);
        }
      );
      await t.test(
        "text posts, pagination, literal search and trending work",
        async () => {
          for (let i = 0; i < 11; i++)
            await store.createPost(first._id, {
              caption: "Another moment " + i,
              location: "",
              tags: ["text"],
              imageId: "",
            });
          const page = await store.listPosts({ limit: 9 }),
            next = await store.listPosts({ limit: 9, cursor: page.nextCursor });
          assert.equal(page.documents.length, 9);
          assert.equal(next.documents.length, 3);
          assert.equal(
            new Set([...page.documents, ...next.documents].map((p) => p.$id))
              .size,
            12
          );
          assert.equal(page.documents[0].mediaType, "text");
          assert.equal(
            (await store.listPosts({ search: "[Mongo]" })).documents.length,
            1
          );
          assert.equal(
            (await store.listPosts({ search: ".*" })).documents.length,
            0
          );
          assert.equal((await store.trending())[0].tag, "text");
        }
      );
      await t.test(
        "deleting a post cascades relationships and unused media metadata",
        async () => {
          const updated = await store.updateProfile(
            first._id,
            first._id.toHexString(),
            { name: "Updated member", bio: "Hello Vibora" }
          );
          assert.equal(updated.name, "Updated member");
          await store.deletePost(first._id, post.$id);
          await assert.rejects(store.getPost(post.$id), status(404));
          for (const collection of [
            store.likes,
            store.comments,
            store.shares,
            store.saves,
          ])
            assert.equal(
              await collection.countDocuments({
                postId: new ObjectId(post.$id),
              }),
              0
            );
          assert.equal(
            await store.media.countDocuments({ _id: new ObjectId(mediaId) }),
            0
          );
          assert.equal(await store.users.countDocuments(), 3);
        }
      );
    } finally {
      if (db && /^vibora_test_[a-f\d]{24}$/.test(db.databaseName))
        await db.dropDatabase();
      await client.close();
    }
  }
);
