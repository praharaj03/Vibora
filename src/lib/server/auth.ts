import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getDatabase } from "./mongodb.ts";
import { SocialStore } from "./social.ts";
import { ApiError } from "./errors.ts";
import type { ObjectId } from "mongodb";
export async function requireActor() {
  const { userId } = await auth();
  if (!userId) throw new ApiError(401, "Unauthorized");
  const store = new SocialStore(await getDatabase());
  await store.ensureIndexes();
  let actor = await store.users.findOne({ clerkId: userId });
  if (!actor) {
    const user = await currentUser();
    if (!user || user.id !== userId) throw new ApiError(401, "Unauthorized");
    if (
      !user.primaryEmailAddress ||
      user.primaryEmailAddress.verification?.status !== "verified"
    )
      throw new ApiError(
        422,
        "Verify an email address in your account to continue."
      );
    actor = await store.ensureUser({
      id: user.id,
      name: user.fullName || "",
      username: user.username,
      email: user.primaryEmailAddress.emailAddress,
      imageUrl: user.imageUrl,
    });
  }
  return { store, actor };
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    throw new ApiError(403, "Forbidden");
}
export async function rateLimit(
  store: SocialStore,
  actor: ObjectId,
  operation: string,
  limit = 45
) {
  const bucket = store.db.collection<{
    _id: string;
    count: number;
    expiresAt: Date;
  }>("rate_limits");
  await bucket.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const key = `${actor.toHexString()}:${operation}:${Math.floor(
    Date.now() / 60000
  )}`;
  try {
    await bucket.findOneAndUpdate(
      { _id: key, count: { $lt: limit } },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date(Date.now() + 120000) },
      },
      { upsert: true }
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    )
      throw new ApiError(
        429,
        "You're doing that quickly. Try again in a minute."
      );
    throw error;
  }
}
