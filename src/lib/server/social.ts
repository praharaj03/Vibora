import "server-only";

import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { Db, GridFSBucket, ObjectId, type Filter } from "mongodb";
import sharp from "sharp";
import type {
  DocumentList,
  PostDocument,
  UserDocument,
  UserSummary,
} from "@/types";
import { ApiError } from "./errors.ts";
import {
  escapeSearch,
  MAX_IMAGE_BYTES,
  objectId,
  postInput,
  profileInput,
} from "./validation.ts";
import type { z } from "zod";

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
  createdAt: Date;
  updatedAt: Date;
};
type PostRow = {
  _id: ObjectId;
  creatorId: ObjectId;
  caption: string;
  location: string;
  tags: string[];
  imageId: string;
  likes: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
};
type SaveRow = {
  _id: ObjectId;
  userId: ObjectId;
  postId: ObjectId;
  createdAt: Date;
};

const indexJobs = new Map<string, Promise<void>>();

export function id(value: string) {
  return new ObjectId(objectId.parse(value));
}

export function assertOwner(owner: ObjectId, actor: ObjectId) {
  if (!owner.equals(actor))
    throw new ApiError(403, "You can only change your own content.");
}

export class SocialStore {
  readonly users;
  readonly posts;
  readonly saves;
  readonly bucket;

  constructor(readonly db: Db) {
    this.users = db.collection<UserRow>("users");
    this.posts = db.collection<PostRow>("posts");
    this.saves = db.collection<SaveRow>("saves");
    this.bucket = new GridFSBucket(db, { bucketName: "images" });
  }

  async ensureIndexes() {
    if (!indexJobs.has(this.db.databaseName)) {
      const task = Promise.all([
        this.users.createIndex({ clerkId: 1 }, { unique: true }),
        this.users.createIndex({ username: 1 }, { unique: true }),
        this.posts.createIndex({ creatorId: 1, _id: -1 }),
        this.posts.createIndex({ likes: 1, _id: -1 }),
        this.saves.createIndex({ userId: 1, postId: 1 }, { unique: true }),
      ])
        .then(() => undefined)
        .catch((error: unknown) => {
          indexJobs.delete(this.db.databaseName);
          throw error;
        });
      indexJobs.set(this.db.databaseName, task);
    }
    await indexJobs.get(this.db.databaseName);
  }

  async ensureUser(identity: ClerkIdentity): Promise<UserRow> {
    await this.ensureIndexes();
    const now = new Date();
    const hash = createHash("sha256")
      .update(identity.id)
      .digest("hex")
      .slice(0, 16);
    const row: UserRow = {
      _id: new ObjectId(),
      clerkId: identity.id,
      name: (
        identity.name ||
        identity.username ||
        identity.email.split("@")[0] ||
        "Vibora member"
      ).slice(0, 128),
      username: identity.username || `vibora_${hash}`,
      email: identity.email,
      imageUrl: identity.imageUrl,
      imageId: "",
      bio: "",
      createdAt: now,
      updatedAt: now,
    };
    try {
      const result = await this.users.findOneAndUpdate(
        { clerkId: identity.id },
        { $setOnInsert: row },
        { upsert: true, returnDocument: "after" }
      );
      if (!result) throw new Error("Profile creation failed");
      return result;
    } catch (error) {
      // A second tab can provision the same Clerk identity at the same time.
      if (
        typeof error === "object" &&
        error &&
        "code" in error &&
        error.code === 11000
      ) {
        const existing = await this.users.findOne({ clerkId: identity.id });
        if (existing) return existing;
      }
      throw error;
    }
  }

  summary(user: UserRow): UserSummary {
    return {
      $id: user._id.toHexString(),
      $createdAt: user.createdAt.toISOString(),
      $updatedAt: user.updatedAt.toISOString(),
      name: user.name,
      username: user.username,
      imageUrl: user.imageUrl,
      bio: user.bio,
    };
  }

  async hydrate(rows: PostRow[]): Promise<PostDocument[]> {
    if (!rows.length) return [];
    const creators = await this.users
      .find({ _id: { $in: rows.map((row) => row.creatorId) } })
      .toArray();
    const byId = new Map(
      creators.map((user) => [user._id.toHexString(), this.summary(user)])
    );
    return rows.map((row) => ({
      $id: row._id.toHexString(),
      $createdAt: row.createdAt.toISOString(),
      $updatedAt: row.updatedAt.toISOString(),
      caption: row.caption,
      location: row.location,
      tags: row.tags,
      imageId: row.imageId,
      imageUrl: `/api/files/${row.imageId}`,
      creator: byId.get(row.creatorId.toHexString()) || {
        $id: row.creatorId.toHexString(),
        $createdAt: "",
        $updatedAt: "",
        name: "Vibora member",
        username: "",
        imageUrl: "",
        bio: "",
      },
      likes: row.likes.map((userId) => ({ $id: userId.toHexString() })),
    }));
  }

  async listPosts(
    options: {
      creatorId?: string;
      search?: string;
      cursor?: string;
      limit?: number;
    } = {}
  ): Promise<DocumentList<PostDocument>> {
    const filter: Filter<PostRow> = {};
    if (options.creatorId) filter.creatorId = id(options.creatorId);
    if (options.cursor) filter._id = { $lt: id(options.cursor) };
    if (options.search)
      filter.caption = {
        $regex: escapeSearch(options.search.slice(0, 200)),
        $options: "i",
      };
    const limit = Math.max(1, Math.min(options.limit || 20, 100));
    const rows = await this.posts
      .find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .toArray();
    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);
    return {
      documents: await this.hydrate(page),
      ...(hasMore
        ? { nextCursor: page[page.length - 1]._id.toHexString() }
        : {}),
    };
  }

  async getPost(postId: string): Promise<PostDocument> {
    const row = await this.posts.findOne({ _id: id(postId) });
    if (!row) throw new ApiError(404, "Post not found.");
    return (await this.hydrate([row]))[0];
  }

  async listUsers(limit = 50): Promise<DocumentList<UserSummary>> {
    const rows = await this.users
      .find()
      .sort({ _id: -1 })
      .limit(Math.max(1, Math.min(limit, 100)))
      .toArray();
    return { documents: rows.map((user) => this.summary(user)) };
  }

  async getProfile(userId: string, viewerId: ObjectId): Promise<UserDocument> {
    const user = await this.users.findOne({ _id: id(userId) });
    if (!user) throw new ApiError(404, "Profile not found.");
    const isOwner = user._id.equals(viewerId);
    const [posts, likedRows, saves] = await Promise.all([
      this.listPosts({ creatorId: userId, limit: 100 }),
      isOwner
        ? this.posts
            .find({ likes: user._id })
            .sort({ _id: -1 })
            .limit(100)
            .toArray()
        : [],
      isOwner
        ? this.saves
            .find({ userId: user._id })
            .sort({ _id: -1 })
            .limit(100)
            .toArray()
        : [],
    ]);
    const savedRows = saves.length
      ? await this.posts
          .find({ _id: { $in: saves.map((save) => save.postId) } })
          .toArray()
      : [];
    const [liked, savedPosts] = await Promise.all([
      this.hydrate(likedRows),
      this.hydrate(savedRows),
    ]);
    const savedById = new Map(savedPosts.map((post) => [post.$id, post]));
    return {
      ...this.summary(user),
      email: isOwner ? user.email : "",
      imageId: user.imageId,
      posts: posts.documents,
      liked,
      save: saves.flatMap((save) => {
        const post = savedById.get(save.postId.toHexString());
        return post ? [{ $id: save._id.toHexString(), post }] : [];
      }),
    };
  }

  async ownedImage(imageId: string, actor: ObjectId) {
    const image = await this.db
      .collection("images.files")
      .findOne({ _id: id(imageId) });
    if (!image) throw new ApiError(404, "Image not found.");
    if (image.metadata?.ownerId !== actor.toHexString())
      throw new ApiError(403, "You can only use your own uploads.");
    return image;
  }

  async createPost(actor: ObjectId, input: z.infer<typeof postInput>) {
    const data = postInput.parse(input);
    await this.ownedImage(data.imageId, actor);
    const now = new Date();
    const row: PostRow = {
      _id: new ObjectId(),
      ...data,
      creatorId: actor,
      likes: [],
      createdAt: now,
      updatedAt: now,
    };
    await this.posts.insertOne(row);
    return (await this.hydrate([row]))[0];
  }

  async updatePost(
    actor: ObjectId,
    postId: string,
    input: z.infer<typeof postInput>
  ) {
    const data = postInput.parse(input);
    const post = await this.posts.findOne({ _id: id(postId) });
    if (!post) throw new ApiError(404, "Post not found.");
    assertOwner(post.creatorId, actor);
    await this.ownedImage(data.imageId, actor);
    const updated = await this.posts.findOneAndUpdate(
      { _id: post._id, creatorId: actor },
      { $set: { ...data, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!updated) throw new ApiError(404, "Post not found.");
    if (post.imageId !== data.imageId)
      await this.removeUnusedImage(post.imageId, actor);
    return (await this.hydrate([updated]))[0];
  }

  async deletePost(actor: ObjectId, postId: string) {
    const post = await this.posts.findOne({ _id: id(postId) });
    if (!post) throw new ApiError(404, "Post not found.");
    assertOwner(post.creatorId, actor);
    await this.posts.deleteOne({ _id: post._id, creatorId: actor });
    await this.saves.deleteMany({ postId: post._id });
    await this.removeUnusedImage(post.imageId, actor);
    return { status: "ok" };
  }

  async setLike(actor: ObjectId, postId: string, liked: boolean) {
    const updated = await this.posts.findOneAndUpdate(
      { _id: id(postId) },
      liked ? { $addToSet: { likes: actor } } : { $pull: { likes: actor } },
      { returnDocument: "after" }
    );
    if (!updated) throw new ApiError(404, "Post not found.");
    return (await this.hydrate([updated]))[0];
  }

  async savePost(actor: ObjectId, postId: string) {
    const post = await this.getPost(postId);
    const filter = { userId: actor, postId: id(postId) };
    const saved = await this.saves.findOneAndUpdate(
      filter,
      {
        $setOnInsert: { _id: new ObjectId(), ...filter, createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    if (!saved) throw new Error("Could not save post");
    return { $id: saved._id.toHexString(), post };
  }

  async deleteSave(actor: ObjectId, savedId: string) {
    const result = await this.saves.deleteOne({
      _id: id(savedId),
      userId: actor,
    });
    if (!result.deletedCount) throw new ApiError(404, "Saved post not found.");
    return { status: "ok" };
  }

  async updateProfile(
    actor: ObjectId,
    userId: string,
    input: z.infer<typeof profileInput>
  ) {
    assertOwner(id(userId), actor);
    const data = profileInput.parse(input);
    const current = await this.users.findOne({ _id: actor });
    if (!current) throw new ApiError(404, "Profile not found.");
    const update: Partial<UserRow> = {
      name: data.name,
      bio: data.bio,
      updatedAt: new Date(),
    };
    if (data.imageId) {
      await this.ownedImage(data.imageId, actor);
      update.imageId = data.imageId;
      update.imageUrl = `/api/files/${data.imageId}`;
    }
    await this.users.updateOne({ _id: actor }, { $set: update });
    if (data.imageId && current.imageId && current.imageId !== data.imageId)
      await this.removeUnusedImage(current.imageId, actor);
    return this.getProfile(userId, actor);
  }

  async uploadImage(actor: ObjectId, file: File) {
    if (!file.size || file.size > MAX_IMAGE_BYTES)
      throw new ApiError(413, "Choose an image smaller than 4 MB.");
    const buffer = Buffer.from(await file.arrayBuffer());
    let format: string | undefined;
    try {
      format = (
        await sharp(buffer, { limitInputPixels: 40_000_000 }).metadata()
      ).format;
    } catch {
      throw new ApiError(400, "This image could not be read.");
    }
    if (!format || !["jpeg", "png", "webp"].includes(format))
      throw new ApiError(400, "Use a PNG, JPG, or WEBP image.");
    const upload = this.bucket.openUploadStream(
      file.name.slice(0, 200) || "image",
      {
        metadata: {
          ownerId: actor.toHexString(),
          contentType: `image/${format}`,
        },
      }
    );
    await pipeline(Readable.from(buffer), upload);
    return {
      $id: upload.id.toHexString(),
      imageUrl: `/api/files/${upload.id.toHexString()}`,
    };
  }

  async downloadImage(actor: ObjectId, imageId: string) {
    const image = await this.db
      .collection("images.files")
      .findOne({ _id: id(imageId) });
    if (!image) throw new ApiError(404, "Image not found.");
    const [post, profile] =
      image.metadata?.ownerId === actor.toHexString()
        ? [true, true]
        : await Promise.all([
            this.posts.findOne({ imageId }, { projection: { _id: 1 } }),
            this.users.findOne({ imageId }, { projection: { _id: 1 } }),
          ]);
    if (!post && !profile) throw new ApiError(404, "Image not found.");
    return {
      stream: this.bucket.openDownloadStream(id(imageId)),
      contentType: String(
        image.metadata?.contentType || "application/octet-stream"
      ),
      length: Number(image.length),
    };
  }

  async removeUnusedImage(imageId: string, actor: ObjectId, strict = false) {
    try {
      await this.ownedImage(imageId, actor);
      const [post, user] = await Promise.all([
        this.posts.findOne({ imageId }),
        this.users.findOne({ imageId }),
      ]);
      if (post || user) {
        if (strict) throw new ApiError(409, "This image is still in use.");
        return;
      }
      await this.bucket.delete(id(imageId));
    } catch (error) {
      if (strict) throw error;
      console.error("Unused image cleanup could not be completed.");
    }
    return { status: "ok" };
  }
}
