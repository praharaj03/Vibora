import { auth, currentUser } from "@clerk/nextjs/server";
import { Readable } from "node:stream";
import { ZodError } from "zod";
import { getDatabase } from "@/lib/server/mongodb";
import { SocialStore } from "@/lib/server/social";
import { ApiError } from "@/lib/server/errors";
import { likeInput, MAX_IMAGE_BYTES } from "@/lib/server/validation";

export const runtime = "nodejs";
const noCache = { "Cache-Control": "no-store, private" };
type Context = { params: Promise<{ path: string[] }> };

async function handle(request: Request, context: Context) {
  const { userId } = await auth();
  if (!userId)
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: noCache }
    );

  const url = new URL(request.url);
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin)
      return Response.json(
        { error: "Forbidden" },
        { status: 403, headers: noCache }
      );
  }

  try {
    const { path } = await context.params;
    const [resource, itemId, action] = path;
    if (path.length > 3) throw new ApiError(404, "Not found.");
    const store = new SocialStore(await getDatabase());
    let actor = await store.users.findOne({ clerkId: userId });
    if (!actor) {
      const user = await currentUser();
      if (!user || user.id !== userId) throw new ApiError(401, "Unauthorized");
      if (
        !user.primaryEmailAddress ||
        user.primaryEmailAddress.verification?.status !== "verified"
      ) {
        throw new ApiError(
          422,
          "Add and verify an email address in your account, then retry."
        );
      }
      actor = await store.ensureUser({
        id: user.id,
        name: user.fullName || "",
        username: user.username,
        email: user.primaryEmailAddress.emailAddress,
        imageUrl: user.imageUrl,
      });
    }

    const method = request.method;
    let result: unknown;
    if (resource === "me" && !itemId && method === "GET") {
      result = await store.getProfile(actor._id.toHexString(), actor._id);
    } else if (resource === "posts" && !itemId && method === "GET") {
      const limit = Number(url.searchParams.get("limit") || 20);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        throw new ApiError(400, "Invalid page size.");
      result = await store.listPosts({
        limit,
        cursor: url.searchParams.get("cursor") || undefined,
        search: url.searchParams.get("search") || undefined,
        creatorId: url.searchParams.get("creator") || undefined,
      });
    } else if (resource === "posts" && !itemId && method === "POST") {
      result = await store.createPost(actor._id, await request.json());
    } else if (resource === "posts" && itemId && !action && method === "GET") {
      result = await store.getPost(itemId);
    } else if (
      resource === "posts" &&
      itemId &&
      !action &&
      method === "PATCH"
    ) {
      result = await store.updatePost(actor._id, itemId, await request.json());
    } else if (
      resource === "posts" &&
      itemId &&
      !action &&
      method === "DELETE"
    ) {
      result = await store.deletePost(actor._id, itemId);
    } else if (
      resource === "posts" &&
      itemId &&
      action === "like" &&
      method === "POST"
    ) {
      const data = likeInput.parse(await request.json());
      result = await store.setLike(actor._id, itemId, data.liked);
    } else if (
      resource === "posts" &&
      itemId &&
      action === "save" &&
      method === "POST"
    ) {
      result = await store.savePost(actor._id, itemId);
    } else if (
      resource === "saves" &&
      itemId &&
      !action &&
      method === "DELETE"
    ) {
      result = await store.deleteSave(actor._id, itemId);
    } else if (resource === "users" && !itemId && method === "GET") {
      const limit = Number(url.searchParams.get("limit") || 50);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        throw new ApiError(400, "Invalid page size.");
      result = await store.listUsers(limit);
    } else if (resource === "users" && itemId && !action && method === "GET") {
      result = await store.getProfile(itemId, actor._id);
    } else if (
      resource === "users" &&
      itemId &&
      !action &&
      method === "PATCH"
    ) {
      result = await store.updateProfile(
        actor._id,
        itemId,
        await request.json()
      );
    } else if (resource === "files" && !itemId && method === "POST") {
      if (
        Number(request.headers.get("content-length")) >
        MAX_IMAGE_BYTES + 100_000
      )
        throw new ApiError(413, "Choose an image smaller than 4 MB.");
      const data = await request.formData();
      const file = data.get("file");
      if (!(file instanceof File))
        throw new ApiError(400, "Choose an image to upload.");
      result = await store.uploadImage(actor._id, file);
    } else if (resource === "files" && itemId && !action && method === "GET") {
      const file = await store.downloadImage(actor._id, itemId);
      return new Response(
        Readable.toWeb(file.stream) as ReadableStream<Uint8Array>,
        {
          headers: {
            "Content-Type": file.contentType,
            "Content-Length": String(file.length),
            "Cache-Control": "private, max-age=300",
            "X-Content-Type-Options": "nosniff",
          },
        }
      );
    } else if (
      resource === "files" &&
      itemId &&
      !action &&
      method === "DELETE"
    ) {
      result = await store.removeUnusedImage(itemId, actor._id, true);
    } else {
      throw new ApiError(404, "Not found.");
    }
    return Response.json(result, {
      status: method === "POST" && !itemId ? 201 : 200,
      headers: noCache,
    });
  } catch (error) {
    if (error instanceof ApiError)
      return Response.json(
        { error: error.message },
        { status: error.status, headers: noCache }
      );
    if (error instanceof ZodError || error instanceof SyntaxError) {
      return Response.json(
        { error: "Check your input and try again." },
        { status: 400, headers: noCache }
      );
    }
    console.error(
      "Vibora data request failed",
      error instanceof Error ? error.name : "Unknown error"
    );
    return Response.json(
      { error: "We couldn't load or save your content. Please try again." },
      { status: 503, headers: noCache }
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
