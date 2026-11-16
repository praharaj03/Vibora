import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";
import sharp from "sharp";
import { SocialStore } from "../src/lib/server/social.ts";
import { ApiError } from "../src/lib/server/errors.ts";

test(
  "MongoDB social flow in an isolated temporary database",
  { skip: !process.env.MONGODB_URI },
  async (t) => {
    const client = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      appName: "Vibora integration tests",
    });
    const databaseName = `vibora_test_${randomBytes(12).toString("hex")}`;
    assert.match(databaseName, /^vibora_test_[a-f\d]{24}$/);
    assert.notEqual(databaseName, process.env.MONGODB_DB_NAME || "vibora");
    let database;
    try {
      await client.connect();
      database = client.db(databaseName);
      const store = new SocialStore(database);
      const identity = {
        id: "clerk_test_first",
        name: "First member",
        username: null,
        email: "first@vibora.test",
        imageUrl: "https://example.com/avatar.png",
      };
      const identityB = {
        ...identity,
        id: "clerk_test_second",
        name: "Second member",
        email: "second@vibora.test",
      };
      let first, second, image, post, save;
      const png = await sharp({
        create: { width: 2, height: 2, channels: 3, background: "#877EFF" },
      })
        .png()
        .toBuffer();

      await t.test(
        "concurrent profile provisioning creates one profile for each Clerk identity",
        async () => {
          const rows = await Promise.all(
            Array.from({ length: 4 }, () => store.ensureUser(identity))
          );
          first = rows[0];
          second = await store.ensureUser(identityB);
          assert.ok(rows.every((row) => row._id.equals(first._id)));
          assert.equal(await store.users.countDocuments(), 2);
        }
      );

      await t.test(
        "GridFS uploads round-trip correctly and unposted files stay private",
        async () => {
          image = await store.uploadImage(
            first._id,
            new File([png], "photo.png", { type: "image/png" })
          );
          const download = await store.downloadImage(first._id, image.$id);
          const chunks = [];
          for await (const chunk of download.stream) chunks.push(chunk);
          assert.ok(Buffer.concat(chunks).equals(png));
          await assert.rejects(
            store.downloadImage(second._id, image.$id),
            (error) => error instanceof ApiError && error.status === 404
          );
          await assert.rejects(
            store.uploadImage(
              first._id,
              new File(["not an image"], "spoofed.jpg", { type: "image/jpeg" })
            ),
            (error) => error instanceof ApiError && error.status === 400
          );
        }
      );

      await t.test(
        "posts use the authenticated creator and enforce upload ownership",
        async () => {
          const data = {
            caption: "First [Mongo] moment",
            location: "India",
            tags: ["vibora"],
            imageId: image.$id,
            creatorId: second._id,
          };
          await assert.rejects(
            store.createPost(second._id, data),
            (error) => error instanceof ApiError && error.status === 403
          );
          post = await store.createPost(first._id, data);
          assert.equal(post.creator.$id, first._id.toHexString());
          const download = await store.downloadImage(second._id, image.$id);
          download.stream.destroy();
          await assert.rejects(
            store.removeUnusedImage(image.$id, first._id, true),
            (error) => error instanceof ApiError && error.status === 409
          );
        }
      );

      await t.test(
        "other members cannot update or delete content and profiles",
        async () => {
          await assert.rejects(
            store.updatePost(second._id, post.$id, {
              caption: "Changed caption",
              location: "India",
              tags: [],
              imageId: image.$id,
            }),
            (error) => error instanceof ApiError && error.status === 403
          );
          await assert.rejects(
            store.deletePost(second._id, post.$id),
            (error) => error instanceof ApiError && error.status === 403
          );
          await assert.rejects(
            store.updateProfile(second._id, first._id.toHexString(), {
              name: "Spoofed name",
              bio: "",
            }),
            (error) => error instanceof ApiError && error.status === 403
          );
        }
      );

      await t.test(
        "concurrent likes preserve other members and remain idempotent",
        async () => {
          await Promise.all([
            store.setLike(first._id, post.$id, true),
            store.setLike(second._id, post.$id, true),
            store.setLike(second._id, post.$id, true),
          ]);
          assert.equal((await store.getPost(post.$id)).likes.length, 2);
          await store.setLike(first._id, post.$id, false);
          assert.deepEqual((await store.getPost(post.$id)).likes, [
            { $id: second._id.toHexString() },
          ]);
        }
      );

      await t.test(
        "saved posts are idempotent and private to their owner",
        async () => {
          save = await store.savePost(first._id, post.$id);
          assert.equal(
            (await store.savePost(first._id, post.$id)).$id,
            save.$id
          );
          await assert.rejects(
            store.deleteSave(second._id, save.$id),
            (error) => error instanceof ApiError && error.status === 404
          );
          const own = await store.getProfile(
            first._id.toHexString(),
            first._id
          );
          const other = await store.getProfile(
            first._id.toHexString(),
            second._id
          );
          assert.equal(own.save.length, 1);
          assert.equal(own.email, identity.email);
          assert.deepEqual(other.save, []);
          assert.deepEqual(other.liked, []);
          assert.equal(other.email, "");
          assert.ok(!JSON.stringify(own).includes("clerkId"));
        }
      );

      await t.test(
        "cursor pagination is stable and search treats operators literally",
        async () => {
          for (let index = 0; index < 11; index++)
            await store.createPost(first._id, {
              caption: `Another photo ${index}`,
              location: "India",
              tags: [],
              imageId: image.$id,
            });
          const page = await store.listPosts({ limit: 9 });
          const next = await store.listPosts({
            limit: 9,
            cursor: page.nextCursor,
          });
          assert.equal(page.documents.length, 9);
          assert.equal(next.documents.length, 3);
          assert.equal(
            new Set(
              [...page.documents, ...next.documents].map((item) => item.$id)
            ).size,
            12
          );
          assert.equal(
            (await store.listPosts({ search: "[Mongo]" })).documents.length,
            1
          );
          assert.equal(
            (await store.listPosts({ search: ".*" })).documents.length,
            0
          );
        }
      );

      await t.test(
        "profile edits persist and post deletion removes saved relationships",
        async () => {
          const updated = await store.updateProfile(
            first._id,
            first._id.toHexString(),
            { name: "Updated member", bio: "Vibora profile" }
          );
          assert.equal(updated.name, "Updated member");
          assert.equal(updated.bio, "Vibora profile");
          await store.deletePost(first._id, post.$id);
          assert.equal(
            (await store.getProfile(first._id.toHexString(), first._id)).save
              .length,
            0
          );
          await assert.rejects(
            store.getPost(post.$id),
            (error) => error instanceof ApiError && error.status === 404
          );
        }
      );
    } finally {
      // Only this newly created, randomly named test database can be removed.
      if (database && /^vibora_test_[a-f\d]{24}$/.test(database.databaseName))
        await database.dropDatabase();
      await client.close();
    }
  }
);
