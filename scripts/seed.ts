import { createHash } from "node:crypto";
import { MongoClient, ObjectId, BSON } from "mongodb";
import {
  SocialStore,
  type UserRow,
  type PostRow,
  type MediaRow,
} from "../src/lib/server/social.ts";
import { demoBios, demoPosts } from "./demo-data.ts";
const refreshDemo = process.argv.includes("--refresh-demo");
if (!process.env.MONGODB_URI)
  throw new Error("Set MONGODB_URI before seeding.");
const client = new MongoClient(process.env.MONGODB_URI, {
  appName: "Vibora demo seed",
  serverSelectionTimeoutMS: 10000,
});
const databaseName = process.env.MONGODB_DB_NAME || "vibora";
const key = (label: string) =>
  new ObjectId(
    createHash("sha256")
      .update("vibora-demo-v1:" + label)
      .digest("hex")
      .slice(0, 24)
  );
const names = [
  "Aanya Sen",
  "Kabir Mehta",
  "Mira Kapoor",
  "Arjun Nair",
  "Ishita Rao",
  "Rehan Ali",
  "Tara Bose",
  "Dev Malhotra",
  "Naina Shah",
  "Rishi Das",
  "Sana Khan",
  "Vihaan Patel",
  "Anika Roy",
  "Aditya Menon",
  "Zoya Ahmed",
  "Neel Joshi",
  "Kiara Sethi",
  "Aarav Bhat",
  "Diya Verma",
  "Ishan Suri",
  "Meera Pillai",
  "Rohan Gupta",
  "Avni Kulkarni",
  "Kian Dutta",
  "Rhea Chawla",
  "Yash Anand",
  "Sara Mathew",
  "Dhruv Desai",
  "Myra Sinha",
  "Aryan Gill",
  "Inaya Sheikh",
  "Ved Prakash",
  "Alia Fernandes",
  "Om Banerjee",
  "Siya Reddy",
  "Krish Iyer",
  "Eva Thomas",
  "Ayaan Mir",
  "Vanya Goel",
  "Neil Arora",
  "Aditi Saxena",
  "Samar Jha",
  "Leela Nambiar",
  "Abeer Sood",
  "Pihu Bansal",
  "Shiv Kaur",
  "Amara Paul",
  "Vivaan Jain",
  "Noor Qureshi",
  "Shaurya Lal",
];
const replies = [
  "This is such a lovely perspective.",
  "Adding this to my weekend inspiration.",
  "The light in this moment is beautiful.",
  "Little moments like these make the best memories.",
  "Love the way you see the world.",
  "This is my reminder to slow down today.",
  "So glad you shared this.",
  "That looks like the perfect reset.",
  "There is something special about ordinary days.",
  "A little inspiration for the week ahead.",
];
try {
  await client.connect();
  const db = client.db(databaseName),
    store = new SocialStore(db);
  await store.ensureIndexes();
  const legacy = await store.posts.countDocuments({
    schemaVersion: { $ne: 2 },
  });
  if (legacy)
    throw new Error(
      "Legacy posts found. Migrate existing posts to schemaVersion 2 before seeding."
    );
  const now = new Date(),
    demoUsers: UserRow[] = names.map((name, i) => {
      const handle = name.toLowerCase().replace(/ /g, ".");
      return {
        _id: key("user:" + handle),
        clerkId: "demo:" + handle,
        name,
        username: handle,
        email: handle + "@vibora.example",
        imageUrl: "https://i.pravatar.cc/160?img=" + (i + 1),
        imageId: "",
        bio: demoBios[i],
        isDemo: true,
        createdAt: new Date(now.getTime() - 30 * 86400000),
        updatedAt: now,
      };
    });
  await store.users.bulkWrite(
    demoUsers.map((row) => ({
      updateOne: {
        filter: { clerkId: row.clerkId },
        update: { $setOnInsert: row },
        upsert: true,
      },
    }))
  );
  const posts: PostRow[] = [],
    media: MediaRow[] = [];
  for (let i = 0; i < 100; i++) {
    const owner = demoUsers[i % 50],
      content = demoPosts[i],
      time = new Date(now.getTime() - (100 - i) * 36 * 60000);
    const objectId = key("post:" + i),
      textOnly = content.type === "text",
      video = content.type === "video",
      mediaId = textOnly ? null : key("media:" + i);
    if (mediaId)
      media.push({
        _id: mediaId,
        ownerId: owner._id,
        url: content.url,
        pathname: "demo/v1/post-" + i,
        type: video ? "video" : "image",
        contentType: video ? "video/mp4" : "image/webp",
        size: 0,
        provider: "external",
        status: "ready",
        isDemo: true,
        createdAt: time,
      });
    posts.push({
      _id: objectId,
      creatorId: owner._id,
      caption: content.caption,
      location: "",
      tags: content.tags,
      mediaId,
      schemaVersion: 2,
      isDemo: true,
      createdAt: time,
      updatedAt: time,
    });
  }
  await store.media.bulkWrite(
    media.map((row) => ({
      updateOne: {
        filter: { _id: row._id },
        update: { $setOnInsert: row },
        upsert: true,
      },
    }))
  );
  await store.posts.bulkWrite(
    posts.map((row) => ({
      updateOne: {
        filter: { _id: row._id },
        update: { $setOnInsert: row },
        upsert: true,
      },
    }))
  );
  if (refreshDemo) {
    // Only records bearing the original deterministic seed IDs and ownership may change.
    const usersResult = await store.users.bulkWrite(
      demoUsers.map((row) => ({
        updateOne: {
          filter: { _id: row._id, clerkId: row.clerkId, isDemo: true },
          update: {
            $set: {
              name: row.name,
              username: row.username,
              bio: row.bio,
              imageUrl: row.imageUrl,
              updatedAt: now,
            },
          },
        },
      }))
    );
    const mediaResult = await store.media.bulkWrite(
      media.map((row) => ({
        updateOne: {
          filter: {
            _id: row._id,
            ownerId: row.ownerId,
            isDemo: true,
            provider: "external",
          },
          update: {
            $set: {
              url: row.url,
              type: row.type,
              contentType: row.contentType,
            },
          },
        },
      }))
    );
    const postsResult = await store.posts.bulkWrite(
      posts.map((row) => ({
        updateOne: {
          filter: { _id: row._id, creatorId: row.creatorId, isDemo: true },
          update: {
            $set: {
              caption: row.caption,
              location: row.location,
              tags: row.tags,
              mediaId: row.mediaId,
              updatedAt: now,
            },
          },
        },
      }))
    );
    if (
      usersResult.matchedCount !== 50 ||
      mediaResult.matchedCount !== 92 ||
      postsResult.matchedCount !== 100
    )
      throw new Error(
        "Unexpected demo ownership or record counts; no unrelated records were selected."
      );
    console.log(
      "Refreshed exactly 50 demo profiles, 100 posts, and 92 external media references. Existing IDs and relationships retained."
    );
  }
  const follows = [],
    likes = [],
    comments = [],
    shares = [];
  for (let i = 0; i < 50; i++)
    for (let j = 1; j <= 6 + (i % 8); j++) {
      const followerId = demoUsers[i]._id,
        followingId = demoUsers[(i + j * 3) % 50]._id;
      if (followerId.equals(followingId)) continue;
      follows.push({
        updateOne: {
          filter: { followerId, followingId },
          update: {
            $setOnInsert: {
              _id: key("follow:" + i + ":" + j),
              followerId,
              followingId,
              isDemo: true,
              createdAt: now,
            },
          },
          upsert: true,
        },
      });
    }
  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    for (let j = 0; j < 8 + (i % 22); j++) {
      const userId = demoUsers[(i + j * 7 + 1) % 50]._id;
      likes.push({
        updateOne: {
          filter: { postId: post._id, userId },
          update: {
            $setOnInsert: {
              _id: key("like:" + i + ":" + j),
              postId: post._id,
              userId,
              isDemo: true,
              createdAt: now,
            },
          },
          upsert: true,
        },
      });
    }
    for (let j = 0; j < 1 + (i % 4); j++) {
      const _id = key("comment:" + i + ":" + j);
      comments.push({
        updateOne: {
          filter: { _id },
          update: {
            $setOnInsert: {
              _id,
              postId: post._id,
              authorId: demoUsers[(i + j + 9) % 50]._id,
              body: replies[(i + j) % replies.length],
              isDemo: true,
              createdAt: new Date(post.createdAt.getTime() + (j + 1) * 60000),
            },
          },
          upsert: true,
        },
      });
    }
    for (let j = 0; j < i % 4; j++) {
      const userId = demoUsers[(i + j + 15) % 50]._id;
      shares.push({
        updateOne: {
          filter: { postId: post._id, userId },
          update: {
            $setOnInsert: {
              _id: key("share:" + i + ":" + j),
              postId: post._id,
              userId,
              isDemo: true,
              createdAt: now,
            },
          },
          upsert: true,
        },
      });
    }
  }
  await store.follows.bulkWrite(follows);
  await store.likes.bulkWrite(likes);
  await store.comments.bulkWrite(comments);
  await store.shares.bulkWrite(shares);
  const actual = await store.posts.find({ isDemo: true }).toArray();
  const bytes = actual.map((p) => BSON.calculateObjectSize(p));
  console.log(
    JSON.stringify({
      database: databaseName,
      demoProfiles: await store.users.countDocuments({ isDemo: true }),
      demoPosts: actual.length,
      mediaReferences: media.length,
      follows: await store.follows.countDocuments({ isDemo: true }),
      likes: await store.likes.countDocuments({ isDemo: true }),
      comments: await store.comments.countDocuments({ isDemo: true }),
      shares: await store.shares.countDocuments({ isDemo: true }),
      averagePostBytes: Math.round(
        bytes.reduce((a, b) => a + b, 0) / bytes.length
      ),
    })
  );
  console.log(
    refreshDemo
      ? "Demo refresh complete. Real member records were not selected."
      : "Seed complete. Re-running is safe; use --refresh-demo only to replace seeded content."
  );
} finally {
  await client.close();
}
