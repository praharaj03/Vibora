import { createHash } from "node:crypto";
import { MongoClient, ObjectId, BSON } from "mongodb";
import {
  SocialStore,
  type UserRow,
  type PostRow,
  type MediaRow,
} from "../src/lib/server/social.ts";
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
const themes = [
  {
    tag: "outdoors",
    location: "Manali, India",
    image: "photo-1464822759023-fed622ff2c3b",
    bio: "Chasing quiet trails and big skies.",
    captions: [
      "Took the long way home. The view made a pretty good case for getting lost more often.",
      "A cold morning, a warm flask, and absolutely nowhere else to be. What is your favourite trail?",
    ],
  },
  {
    tag: "coffee",
    location: "Bengaluru, India",
    image: "photo-1442512595331-e89e73853f31",
    bio: "Coffee, slow mornings, and little discoveries.",
    captions: [
      "A small ritual that makes a big difference. Morning coffee with the phone on silent.",
      "Found a little cafe with mismatched chairs and the best playlist. Keeping this corner of the city close.",
    ],
  },
  {
    tag: "architecture",
    location: "Jaipur, India",
    image: "photo-1511818966892-d7d671e672a2",
    bio: "Looking up. Collecting shapes, light, and stories.",
    captions: [
      "Some buildings tell their stories without saying a word. Spent an hour noticing the details.",
      "Today's reminder to look up from the pavement. There is a whole gallery above our heads.",
    ],
  },
  {
    tag: "travel",
    location: "Goa, India",
    image: "photo-1507525428034-b723cf961d3e",
    bio: "One train ticket away from a new story.",
    captions: [
      "The ocean has a way of making a busy week feel very small. A little reset before Monday.",
      "No itinerary today. Just walking until something interesting asks us to stop.",
    ],
  },
  {
    tag: "food",
    location: "Mumbai, India",
    image: "photo-1540189549336-e6e99c3679fe",
    bio: "Trying recipes. Sharing the good ones.",
    captions: [
      "Made lunch from whatever was in the fridge and accidentally found a new favourite.",
      "Sunday cooking is my kind of therapy. What is the one dish you make without looking at a recipe?",
    ],
  },
  {
    tag: "creative",
    location: "Pune, India",
    image: "photo-1513364776144-60967b0f800f",
    bio: "A sketchbook, a curious mind, and a lot of colour.",
    captions: [
      "Twenty minutes of making something just for the fun of it. No brief, no deadline, no undo button.",
      "Trying to get comfortable with unfinished things. A page from today's sketchbook.",
    ],
  },
  {
    tag: "nature",
    location: "Coorg, India",
    image: "photo-1441974231531-c6227db76b6e",
    bio: "Finding a little green in every day.",
    captions: [
      "The forest after the rain smells like a fresh start. Keeping this moment for later.",
      "A reminder to slow down, breathe a little deeper, and notice what is growing around us.",
    ],
  },
  {
    tag: "citylife",
    location: "Delhi, India",
    image: "photo-1519608487953-e999c86e7455",
    bio: "City walks and everyday observations.",
    captions: [
      "Same city, different hour, completely different story. Evening walks never disappoint.",
      "A few moments from the walk between work and home. Ordinary days have their own kind of magic.",
    ],
  },
  {
    tag: "weekend",
    location: "Rishikesh, India",
    image: "photo-1470770841072-f978cf4d019e",
    bio: "Making room for the things that matter.",
    captions: [
      "Swapped a screen for a view this weekend. Highly recommend putting nothing on the calendar sometimes.",
      "A little distance from the routine. Came back with a clear head and a camera full of memories.",
    ],
  },
  {
    tag: "photography",
    location: "Shillong, India",
    image: "photo-1470071459604-3b5ec3a7fe05",
    bio: "Collecting light. Telling little visual stories.",
    captions: [
      "Woke up early enough to catch the world before it got busy. Worth every minute of lost sleep.",
      "Playing with light and finding something new in a place I have visited a hundred times.",
    ],
  },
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
      const theme = themes[i % themes.length];
      return {
        _id: key("user:" + handle),
        clerkId: "demo:" + handle,
        name,
        username: handle,
        email: handle + "@vibora.example",
        imageUrl: "https://i.pravatar.cc/96?img=" + (i + 1),
        imageId: "",
        bio: theme.bio,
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
      theme = themes[i % 10],
      round = Math.floor(i / 50),
      time = new Date(now.getTime() - (100 - i) * 36 * 60000);
    const objectId = key("post:" + i),
      textOnly = i % 13 === 0,
      video = i % 23 === 0 && !textOnly,
      mediaId = textOnly ? null : key("media:" + i);
    if (mediaId)
      media.push({
        _id: mediaId,
        ownerId: owner._id,
        url: video
          ? "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
          : `https://images.unsplash.com/${theme.image}?auto=format&fit=crop&w=1080&q=75`,
        pathname: "demo/v1/post-" + i,
        type: video ? "video" : "image",
        contentType: video ? "video/mp4" : "image/jpeg",
        size: 0,
        provider: "external",
        status: "ready",
        isDemo: true,
        createdAt: time,
      });
    posts.push({
      _id: objectId,
      creatorId: owner._id,
      caption: theme.captions[round],
      location: theme.location,
      tags: [theme.tag, "littlemoments"],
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
    "Seed complete. Re-running is safe; existing content is never reset."
  );
} finally {
  await client.close();
}
