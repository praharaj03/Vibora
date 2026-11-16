import "server-only";
import { createHash } from "node:crypto";
import { Db, ObjectId, type Filter } from "mongodb";
import type { z } from "zod";
import type {
  UserSummary,
  UserDocument,
  PostDocument,
  CommentDocument,
  DocumentList,
} from "@/types";
import { ApiError } from "./errors.ts";
import {
  objectId,
  postInput,
  profileInput,
  commentInput,
  mediaInput,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  escapeSearch,
} from "./validation.ts";

export type ClerkIdentity = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  imageUrl: string;
};
export type UserRow = {
  _id: ObjectId;
  clerkId: string;
  name: string;
  username: string;
  email: string;
  imageUrl: string;
  imageId: string;
  bio: string;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
};
export type PostRow = {
  _id: ObjectId;
  creatorId: ObjectId;
  caption: string;
  location: string;
  tags: string[];
  mediaId: ObjectId | null;
  schemaVersion: 2;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
};
export type MediaRow = {
  _id: ObjectId;
  ownerId: ObjectId;
  url: string;
  pathname: string;
  type: "image" | "video";
  contentType: string;
  size: number;
  provider: "blob" | "external";
  status: "pending" | "ready";
  createdAt: Date;
  isDemo?: boolean;
};
type Edge = {
  _id: ObjectId;
  postId: ObjectId;
  userId: ObjectId;
  createdAt: Date;
  isDemo?: boolean;
};
type Follow = {
  _id: ObjectId;
  followerId: ObjectId;
  followingId: ObjectId;
  createdAt: Date;
  isDemo?: boolean;
};
type Comment = {
  _id: ObjectId;
  postId: ObjectId;
  authorId: ObjectId;
  body: string;
  createdAt: Date;
  isDemo?: boolean;
};
const indexJobs = new Map<string, Promise<void>>();
export function id(value: string) {
  return new ObjectId(objectId.parse(value));
}
export function assertOwner(owner: ObjectId, actor: ObjectId) {
  if (!owner.equals(actor))
    throw new ApiError(403, "You can only change your own content.");
}
const same = (a: ObjectId, b?: ObjectId) => !!b && a.equals(b);

export class SocialStore {
  readonly users;
  readonly posts;
  readonly saves;
  readonly likes;
  readonly follows;
  readonly comments;
  readonly shares;
  readonly media;
  constructor(readonly db: Db) {
    this.users = db.collection<UserRow>("users");
    this.posts = db.collection<PostRow>("posts");
    this.saves = db.collection<Edge>("saves");
    this.likes = db.collection<Edge>("likes");
    this.follows = db.collection<Follow>("follows");
    this.comments = db.collection<Comment>("comments");
    this.shares = db.collection<Edge>("shares");
    this.media = db.collection<MediaRow>("media");
  }
  async ensureIndexes() {
    if (!indexJobs.has(this.db.databaseName))
      indexJobs.set(
        this.db.databaseName,
        Promise.all([
          this.users.createIndex({ clerkId: 1 }, { unique: true }),
          this.users.createIndex({ username: 1 }, { unique: true }),
          this.posts.createIndex({ createdAt: -1, _id: -1 }),
          this.posts.createIndex({ creatorId: 1, createdAt: -1, _id: -1 }),
          this.posts.createIndex({ tags: 1, createdAt: -1, _id: -1 }),
          ...[this.likes, this.saves, this.shares].flatMap((c) => [
            c.createIndex({ postId: 1, userId: 1 }, { unique: true }),
            c.createIndex({ userId: 1, _id: -1 }),
          ]),
          this.follows.createIndex(
            { followerId: 1, followingId: 1 },
            { unique: true }
          ),
          this.follows.createIndex({ followingId: 1, _id: -1 }),
          this.comments.createIndex({ postId: 1, _id: -1 }),
          this.media.createIndex({ pathname: 1 }, { unique: true }),
          this.media.createIndex({ ownerId: 1, createdAt: -1 }),
        ])
          .then(() => undefined)
          .catch((e) => {
            indexJobs.delete(this.db.databaseName);
            throw e;
          })
      );
    await indexJobs.get(this.db.databaseName);
  }
  async ensureUser(identity: ClerkIdentity): Promise<UserRow> {
    await this.ensureIndexes();
    const now = new Date();
    const row: UserRow = {
      _id: new ObjectId(),
      clerkId: identity.id,
      name: (
        identity.name ||
        identity.username ||
        identity.email.split("@")[0] ||
        "Vibora member"
      ).slice(0, 128),
      username:
        identity.username ||
        `vibora_${createHash("sha256")
          .update(identity.id)
          .digest("hex")
          .slice(0, 16)}`,
      email: identity.email,
      imageUrl: identity.imageUrl,
      imageId: "",
      bio: "",
      createdAt: now,
      updatedAt: now,
    };
    try {
      const user = await this.users.findOneAndUpdate(
        { clerkId: identity.id },
        { $setOnInsert: row },
        { upsert: true, returnDocument: "after" }
      );
      if (!user) throw Error("Profile creation failed");
      return user;
    } catch (e) {
      if (e && typeof e === "object" && "code" in e && e.code === 11000) {
        const existing = await this.users.findOne({ clerkId: identity.id });
        if (existing) return existing;
        if (identity.username)
          return this.ensureUser({ ...identity, username: null });
      }
      throw e;
    }
  }
  async userSummaries(
    rows: UserRow[],
    viewer?: ObjectId
  ): Promise<UserSummary[]> {
    const ids = rows.map((r) => r._id);
    if (!ids.length) return [];
    const [followers, following, posts, edges] = await Promise.all([
      this.follows
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { followingId: { $in: ids } } },
          { $group: { _id: "$followingId", count: { $sum: 1 } } },
        ])
        .toArray(),
      this.follows
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { followerId: { $in: ids } } },
          { $group: { _id: "$followerId", count: { $sum: 1 } } },
        ])
        .toArray(),
      this.posts
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { creatorId: { $in: ids } } },
          { $group: { _id: "$creatorId", count: { $sum: 1 } } },
        ])
        .toArray(),
      viewer
        ? this.follows
            .find({ followerId: viewer, followingId: { $in: ids } })
            .toArray()
        : [],
    ]);
    const counts = (values: { _id: ObjectId; count: number }[]) =>
      new Map(values.map((v) => [v._id.toHexString(), v.count]));
    const a = counts(followers),
      b = counts(following),
      c = counts(posts),
      followed = new Set(edges.map((e) => e.followingId.toHexString()));
    return rows.map((r) => ({
      $id: r._id.toHexString(),
      $createdAt: r.createdAt.toISOString(),
      $updatedAt: r.updatedAt.toISOString(),
      name: r.name,
      username: r.username,
      imageUrl: r.imageUrl,
      bio: r.bio,
      followerCount: a.get(r._id.toHexString()) || 0,
      followingCount: b.get(r._id.toHexString()) || 0,
      postCount: c.get(r._id.toHexString()) || 0,
      isFollowing: followed.has(r._id.toHexString()),
      isDemo: !!r.isDemo,
    }));
  }
  async hydrate(rows: PostRow[], viewer?: ObjectId): Promise<PostDocument[]> {
    if (!rows.length) return [];
    const ids = rows.map((r) => r._id);
    const count = (collection: typeof this.likes) =>
      collection
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { postId: { $in: ids } } },
          { $group: { _id: "$postId", count: { $sum: 1 } } },
        ])
        .toArray();
    const [creators, media, likes, comments, shares, myLikes, mySaves] =
      await Promise.all([
        this.users
          .find({ _id: { $in: rows.map((r) => r.creatorId) } })
          .toArray(),
        this.media
          .find({
            _id: { $in: rows.flatMap((r) => (r.mediaId ? [r.mediaId] : [])) },
          })
          .toArray(),
        count(this.likes),
        this.comments
          .aggregate<{ _id: ObjectId; count: number }>([
            { $match: { postId: { $in: ids } } },
            { $group: { _id: "$postId", count: { $sum: 1 } } },
          ])
          .toArray(),
        count(this.shares),
        viewer
          ? this.likes.find({ userId: viewer, postId: { $in: ids } }).toArray()
          : [],
        viewer
          ? this.saves.find({ userId: viewer, postId: { $in: ids } }).toArray()
          : [],
      ]);
    const authors = new Map(
      (await this.userSummaries(creators, viewer)).map((u) => [u.$id, u])
    );
    const mediaMap = new Map(media.map((m) => [m._id.toHexString(), m]));
    const counts = (a: { _id: ObjectId; count: number }[]) =>
      new Map(a.map((v) => [v._id.toHexString(), v.count]));
    const lc = counts(likes),
      cc = counts(comments),
      sc = counts(shares),
      liked = new Set(myLikes.map((e) => e.postId.toHexString())),
      saved = new Set(mySaves.map((e) => e.postId.toHexString()));
    return rows
      .filter((r) => authors.has(r.creatorId.toHexString()))
      .map((r) => {
        const m = r.mediaId ? mediaMap.get(r.mediaId.toHexString()) : null;
        const key = r._id.toHexString();
        return {
          $id: key,
          $createdAt: r.createdAt.toISOString(),
          $updatedAt: r.updatedAt.toISOString(),
          creator: authors.get(r.creatorId.toHexString())!,
          caption: r.caption,
          location: r.location,
          tags: r.tags,
          imageId: r.mediaId?.toHexString() || "",
          imageUrl: m?.url || "",
          mediaType: m?.type || "text",
          likeCount: lc.get(key) || 0,
          commentCount: cc.get(key) || 0,
          shareCount: sc.get(key) || 0,
          isLiked: liked.has(key),
          isSaved: saved.has(key),
        };
      });
  }
  async listPosts(
    options: {
      creatorId?: string;
      search?: string;
      cursor?: string;
      limit?: number;
      following?: boolean;
      tag?: string;
    } = {},
    viewer?: ObjectId
  ): Promise<DocumentList<PostDocument>> {
    const filter: Filter<PostRow> = { schemaVersion: 2 };
    if (options.creatorId) filter.creatorId = id(options.creatorId);
    if (options.cursor) {
      const match = /^(\d{13})_([a-f\d]{24})$/.exec(options.cursor);
      if (!match) throw new ApiError(400, "Invalid cursor.");
      const date = new Date(Number(match[1]));
      filter.$and = [
        {
          $or: [
            { createdAt: { $lt: date } },
            { createdAt: date, _id: { $lt: id(match[2]) } },
          ],
        },
      ];
    }
    if (options.search)
      filter.$or = [
        {
          caption: {
            $regex: escapeSearch(options.search.slice(0, 200)),
            $options: "i",
          },
        },
        {
          tags: {
            $regex: escapeSearch(options.search.slice(0, 200)),
            $options: "i",
          },
        },
      ];
    if (options.tag) filter.tags = options.tag;
    if (options.following) {
      if (!viewer) return { documents: [] };
      const following = await this.follows
        .find({ followerId: viewer })
        .project<{ followingId: ObjectId }>({ followingId: 1 })
        .toArray();
      filter.creatorId = { $in: following.map((e) => e.followingId) };
    }
    const limit = Math.max(1, Math.min(options.limit || 20, 100));
    const all = await this.posts
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .toArray(),
      page = all.slice(0, limit);
    const last = page.at(-1);
    return {
      documents: await this.hydrate(page, viewer),
      ...(all.length > limit && last
        ? {
            nextCursor: `${last.createdAt.getTime()}_${last._id.toHexString()}`,
          }
        : {}),
    };
  }
  async getPost(postId: string, viewer?: ObjectId) {
    const row = await this.posts.findOne({ _id: id(postId), schemaVersion: 2 });
    if (!row) throw new ApiError(404, "Post not found.");
    const result = (await this.hydrate([row], viewer))[0];
    if (!result) throw new ApiError(404, "Post not found.");
    return result;
  }
  async listUsers(limit = 50, viewer?: ObjectId, search = "") {
    const filter: Filter<UserRow> = search
      ? {
          $or: [
            {
              name: {
                $regex: escapeSearch(search.slice(0, 80)),
                $options: "i",
              },
            },
            {
              username: {
                $regex: escapeSearch(search.slice(0, 80)),
                $options: "i",
              },
            },
          ],
        }
      : {};
    return {
      documents: await this.userSummaries(
        await this.users
          .find(filter)
          .sort({ _id: -1 })
          .limit(Math.max(1, Math.min(limit, 100)))
          .toArray(),
        viewer
      ),
    };
  }
  async getProfile(userId: string, viewer: ObjectId): Promise<UserDocument> {
    const user = await this.users.findOne({ _id: id(userId) });
    if (!user) throw new ApiError(404, "Profile not found.");
    const own = same(user._id, viewer);
    const [posts, likedEdges, saves] = await Promise.all([
      this.listPosts({ creatorId: userId, limit: 100 }, viewer),
      own
        ? this.likes
            .find({ userId: user._id })
            .sort({ _id: -1 })
            .limit(100)
            .toArray()
        : [],
      own
        ? this.saves
            .find({ userId: user._id })
            .sort({ _id: -1 })
            .limit(100)
            .toArray()
        : [],
    ]);
    const hydrateEdges = async (edges: Edge[]) => {
      const rows = await this.posts
        .find({ _id: { $in: edges.map((e) => e.postId) }, schemaVersion: 2 })
        .toArray();
      const map = new Map(
        (await this.hydrate(rows, viewer)).map((p) => [p.$id, p])
      );
      return edges.flatMap((e) => {
        const p = map.get(e.postId.toHexString());
        return p ? [{ $id: e._id.toHexString(), post: p }] : [];
      });
    };
    const [liked, saved, summary] = await Promise.all([
      hydrateEdges(likedEdges),
      hydrateEdges(saves),
      this.userSummaries([user], viewer),
    ]);
    return {
      ...summary[0],
      email: own ? user.email : "",
      imageId: user.imageId,
      posts: posts.documents,
      liked: liked.map((e) => e.post),
      save: saved,
    };
  }
  async ownedMedia(mediaId: string, actor: ObjectId) {
    const media = await this.media.findOne({
      _id: id(mediaId),
      status: "ready",
    });
    if (!media) throw new ApiError(404, "Media not found.");
    assertOwner(media.ownerId, actor);
    return media;
  }
  async createPost(actor: ObjectId, input: z.infer<typeof postInput>) {
    const data = postInput.parse(input);
    if (data.imageId) await this.ownedMedia(data.imageId, actor);
    const now = new Date();
    const row: PostRow = {
      _id: new ObjectId(),
      creatorId: actor,
      caption: data.caption,
      location: data.location,
      tags: [...new Set(data.tags)],
      mediaId: data.imageId ? id(data.imageId) : null,
      schemaVersion: 2,
      createdAt: now,
      updatedAt: now,
    };
    await this.posts.insertOne(row);
    return (await this.hydrate([row], actor))[0];
  }
  async updatePost(
    actor: ObjectId,
    postId: string,
    input: z.infer<typeof postInput>
  ) {
    const data = postInput.parse(input),
      post = await this.posts.findOne({ _id: id(postId) });
    if (!post) throw new ApiError(404, "Post not found.");
    assertOwner(post.creatorId, actor);
    if (data.imageId) await this.ownedMedia(data.imageId, actor);
    await this.posts.updateOne(
      { _id: post._id, creatorId: actor },
      {
        $set: {
          caption: data.caption,
          location: data.location,
          tags: [...new Set(data.tags)],
          mediaId: data.imageId ? id(data.imageId) : null,
          updatedAt: new Date(),
        },
      }
    );
    if (post.mediaId?.toHexString() !== data.imageId && post.mediaId)
      await this.removeUnusedMedia(post.mediaId.toHexString(), actor);
    return this.getPost(postId, actor);
  }
  async deletePost(actor: ObjectId, postId: string) {
    const post = await this.posts.findOne({ _id: id(postId) });
    if (!post) throw new ApiError(404, "Post not found.");
    assertOwner(post.creatorId, actor);
    await this.posts.deleteOne({ _id: post._id, creatorId: actor });
    await Promise.all([
      this.likes.deleteMany({ postId: post._id }),
      this.comments.deleteMany({ postId: post._id }),
      this.shares.deleteMany({ postId: post._id }),
      this.saves.deleteMany({ postId: post._id }),
    ]);
    if (post.mediaId)
      await this.removeUnusedMedia(post.mediaId.toHexString(), actor);
    return { status: "ok" };
  }
  async setLike(actor: ObjectId, postId: string, liked: boolean) {
    await this.getPost(postId, actor);
    const filter = { postId: id(postId), userId: actor };
    if (liked)
      await this.likes.updateOne(
        filter,
        {
          $setOnInsert: {
            _id: new ObjectId(),
            ...filter,
            createdAt: new Date(),
          },
        },
        { upsert: true }
      );
    else await this.likes.deleteOne(filter);
    return this.getPost(postId, actor);
  }
  async savePost(actor: ObjectId, postId: string) {
    const post = await this.getPost(postId, actor),
      filter = { userId: actor, postId: id(postId) };
    const edge = await this.saves.findOneAndUpdate(
      filter,
      {
        $setOnInsert: { _id: new ObjectId(), ...filter, createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    if (!edge) throw Error("Save failed");
    return { $id: edge._id.toHexString(), post };
  }
  async deleteSave(actor: ObjectId, savedId: string) {
    const result = await this.saves.deleteOne({
      _id: id(savedId),
      userId: actor,
    });
    if (!result.deletedCount) throw new ApiError(404, "Saved post not found.");
    return { status: "ok" };
  }
  async unsavePost(actor: ObjectId, postId: string) {
    await this.saves.deleteOne({ postId: id(postId), userId: actor });
    return { status: "ok" };
  }
  async setFollow(actor: ObjectId, targetId: string, following: boolean) {
    const target = id(targetId);
    if (same(target, actor))
      throw new ApiError(400, "You cannot follow yourself.");
    if (!(await this.users.findOne({ _id: target })))
      throw new ApiError(404, "Profile not found.");
    const filter = { followerId: actor, followingId: target };
    if (following)
      await this.follows.updateOne(
        filter,
        {
          $setOnInsert: {
            _id: new ObjectId(),
            ...filter,
            createdAt: new Date(),
          },
        },
        { upsert: true }
      );
    else await this.follows.deleteOne(filter);
    return this.getProfile(targetId, actor);
  }
  async listConnections(
    userId: string,
    kind: "followers" | "following",
    viewer: ObjectId,
    cursor?: string
  ) {
    const filter: Filter<Follow> =
      kind === "followers"
        ? { followingId: id(userId) }
        : { followerId: id(userId) };
    if (cursor) filter._id = { $lt: id(cursor) };
    const rows = await this.follows
        .find(filter)
        .sort({ _id: -1 })
        .limit(51)
        .toArray(),
      page = rows.slice(0, 50);
    const userIds = page.map((e) =>
      kind === "followers" ? e.followerId : e.followingId
    );
    const summaries = await this.userSummaries(
      await this.users.find({ _id: { $in: userIds } }).toArray(),
      viewer
    );
    const map = new Map(summaries.map((u) => [u.$id, u]));
    return {
      documents: userIds.flatMap((key) => {
        const u = map.get(key.toHexString());
        return u ? [u] : [];
      }),
      ...(rows.length > 50
        ? { nextCursor: page.at(-1)!._id.toHexString() }
        : {}),
    };
  }
  async listComments(
    postId: string,
    viewer?: ObjectId,
    cursor?: string
  ): Promise<DocumentList<CommentDocument>> {
    const post = await this.getPost(postId, viewer),
      filter: Filter<Comment> = { postId: id(postId) };
    if (cursor) filter._id = { $lt: id(cursor) };
    const all = await this.comments
        .find(filter)
        .sort({ _id: -1 })
        .limit(21)
        .toArray(),
      page = all.slice(0, 20);
    const authors = new Map(
      (
        await this.userSummaries(
          await this.users
            .find({ _id: { $in: page.map((c) => c.authorId) } })
            .toArray(),
          viewer
        )
      ).map((u) => [u.$id, u])
    );
    return {
      documents: page.flatMap((c) => {
        const author = authors.get(c.authorId.toHexString());
        return author
          ? [
              {
                $id: c._id.toHexString(),
                $createdAt: c.createdAt.toISOString(),
                body: c.body,
                author,
                canDelete:
                  same(c.authorId, viewer) ||
                  post.creator.$id === viewer?.toHexString(),
              },
            ]
          : [];
      }),
      ...(all.length > 20
        ? { nextCursor: page.at(-1)!._id.toHexString() }
        : {}),
    };
  }
  async addComment(actor: ObjectId, postId: string, body: string) {
    const data = commentInput.parse({ body });
    await this.getPost(postId, actor);
    const row: Comment = {
      _id: new ObjectId(),
      postId: id(postId),
      authorId: actor,
      body: data.body,
      createdAt: new Date(),
    };
    await this.comments.insertOne(row);
    return {
      $id: row._id.toHexString(),
      $createdAt: row.createdAt.toISOString(),
      body: row.body,
      author: (
        await this.userSummaries(
          [(await this.users.findOne({ _id: actor })) as UserRow],
          actor
        )
      )[0],
      canDelete: true,
    };
  }
  async deleteComment(actor: ObjectId, commentId: string) {
    const comment = await this.comments.findOne({ _id: id(commentId) });
    if (!comment) throw new ApiError(404, "Comment not found.");
    const post = await this.posts.findOne({ _id: comment.postId });
    if (
      !same(comment.authorId, actor) &&
      !same(post?.creatorId || new ObjectId(), actor)
    )
      throw new ApiError(
        403,
        "You can only delete your own comments or comments on your posts."
      );
    await this.comments.deleteOne({ _id: comment._id });
    return { status: "ok" };
  }
  async sharePost(actor: ObjectId, postId: string) {
    await this.getPost(postId, actor);
    const filter = { postId: id(postId), userId: actor };
    await this.shares.updateOne(
      filter,
      {
        $setOnInsert: { _id: new ObjectId(), ...filter, createdAt: new Date() },
      },
      { upsert: true }
    );
    return this.getPost(postId, actor);
  }
  async updateProfile(
    actor: ObjectId,
    userId: string,
    input: z.infer<typeof profileInput>
  ) {
    assertOwner(id(userId), actor);
    const data = profileInput.parse(input),
      current = await this.users.findOne({ _id: actor });
    if (!current) throw new ApiError(404, "Profile not found.");
    const update: Partial<UserRow> = {
      name: data.name,
      bio: data.bio,
      updatedAt: new Date(),
    };
    if (data.imageId) {
      const media = await this.ownedMedia(data.imageId, actor);
      if (media.type !== "image")
        throw new ApiError(400, "Choose a photo for your avatar.");
      update.imageId = data.imageId;
      update.imageUrl = media.url;
    }
    await this.users.updateOne({ _id: actor }, { $set: update });
    if (data.imageId && current.imageId && current.imageId !== data.imageId)
      await this.removeUnusedMedia(current.imageId, actor);
    return this.getProfile(userId, actor);
  }
  async prepareMedia(actor: ObjectId, input: z.infer<typeof mediaInput>) {
    const data = mediaInput.parse(input),
      type = data.contentType.startsWith("video/") ? "video" : "image";
    if (data.purpose === "avatar" && type !== "image")
      throw new ApiError(400, "Choose a photo for your avatar.");
    if (type === "image" && data.size > MAX_IMAGE_BYTES)
      throw new ApiError(413, "Photos must be under 10 MB.");
    const key = new ObjectId(),
      extension = data.contentType.split("/")[1];
    const row: MediaRow = {
      _id: key,
      ownerId: actor,
      url: "",
      pathname: `users/${actor.toHexString()}/${key.toHexString()}.${extension}`,
      type,
      contentType: data.contentType,
      size: data.size,
      provider: "blob",
      status: "pending",
      createdAt: new Date(),
    };
    await this.media.insertOne(row);
    return {
      $id: key.toHexString(),
      pathname: row.pathname,
      type,
      maxSize: type === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES,
    };
  }
  async finalizeMedia(actor: ObjectId, mediaId: string) {
    const record = await this.media.findOne({ _id: id(mediaId) });
    if (!record) throw new ApiError(404, "Upload not found.");
    assertOwner(record.ownerId, actor);
    if (record.status !== "ready") {
      const { head } = await import("@vercel/blob");
      const blob = await head(record.pathname);
      if (
        blob.pathname !== record.pathname ||
        blob.contentType !== record.contentType ||
        blob.size > record.size
      )
        throw new ApiError(400, "Upload validation failed.");
      await this.media.updateOne(
        { _id: record._id, ownerId: actor },
        { $set: { url: blob.url, size: blob.size, status: "ready" } }
      );
      record.url = blob.url;
      record.size = blob.size;
    }
    return {
      $id: mediaId,
      url: record.url,
      type: record.type,
      contentType: record.contentType,
      size: record.size,
    };
  }
  async removeUnusedMedia(mediaId: string, actor: ObjectId, strict = false) {
    try {
      const record = await this.media.findOne({ _id: id(mediaId) });
      if (!record) return { status: "ok" };
      assertOwner(record.ownerId, actor);
      const [post, user] = await Promise.all([
        this.posts.findOne({ mediaId: record._id }),
        this.users.findOne({ imageId: mediaId }),
      ]);
      if (post || user) {
        if (strict) throw new ApiError(409, "This media is still in use.");
        return { status: "in-use" };
      }
      if (record.provider === "blob") {
        const { del } = await import("@vercel/blob");
        await del(record.url || record.pathname);
      }
      await this.media.deleteOne({ _id: record._id, ownerId: actor });
    } catch (e) {
      if (strict) throw e;
      console.error("Unused media cleanup needs retry.");
    }
    return { status: "ok" };
  }
  async trending() {
    return this.posts
      .aggregate<{ tag: string; count: number }>([
        { $match: { schemaVersion: 2 } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
        { $project: { _id: 0, tag: "$_id", count: 1 } },
      ])
      .toArray();
  }
}
