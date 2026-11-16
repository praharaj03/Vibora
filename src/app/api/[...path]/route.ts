import { ZodError } from "zod";
import { requireActor, sameOrigin, rateLimit } from "@/lib/server/auth";
import { ApiError } from "@/lib/server/errors";
import { likeInput, followInput, commentInput } from "@/lib/server/validation";
export const runtime = "nodejs";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store, private" };
type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context) {
  try {
    const { store, actor } = await requireActor();
    const { path } = await context.params;
    const [resource, itemId, action] = path;
    const method = request.method;
    const url = new URL(request.url);
    if (path.length > 3) throw new ApiError(404, "Not found.");
    if (method !== "GET") {
      sameOrigin(request);
      await rateLimit(
        store,
        actor._id,
        `${resource}:${action || method}`,
        resource === "media"
          ? 10
          : resource === "comments" || action === "comments"
          ? 20
          : 60
      );
    }
    let result: unknown;
    if (resource === "me" && !itemId && method === "GET")
      result = await store.getProfile(actor._id.toHexString(), actor._id);
    else if (resource === "posts" && !itemId && method === "GET") {
      const limit = Number(url.searchParams.get("limit") || 20);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        throw new ApiError(400, "Invalid page size.");
      result = await store.listPosts(
        {
          limit,
          cursor: url.searchParams.get("cursor") || undefined,
          search: url.searchParams.get("search") || undefined,
          creatorId: url.searchParams.get("creator") || undefined,
          following: url.searchParams.get("feed") === "following",
          tag: url.searchParams.get("tag") || undefined,
        },
        actor._id
      );
    } else if (resource === "posts" && !itemId && method === "POST")
      result = await store.createPost(actor._id, await request.json());
    else if (resource === "posts" && itemId && !action && method === "GET")
      result = await store.getPost(itemId, actor._id);
    else if (resource === "posts" && itemId && !action && method === "PATCH")
      result = await store.updatePost(actor._id, itemId, await request.json());
    else if (resource === "posts" && itemId && !action && method === "DELETE")
      result = await store.deletePost(actor._id, itemId);
    else if (
      resource === "posts" &&
      itemId &&
      action === "like" &&
      method === "POST"
    )
      result = await store.setLike(
        actor._id,
        itemId,
        likeInput.parse(await request.json()).liked
      );
    else if (
      resource === "posts" &&
      itemId &&
      action === "save" &&
      method === "POST"
    )
      result = await store.savePost(actor._id, itemId);
    else if (
      resource === "posts" &&
      itemId &&
      action === "save" &&
      method === "DELETE"
    )
      result = await store.unsavePost(actor._id, itemId);
    else if (
      resource === "posts" &&
      itemId &&
      action === "share" &&
      method === "POST"
    )
      result = await store.sharePost(actor._id, itemId);
    else if (
      resource === "posts" &&
      itemId &&
      action === "comments" &&
      method === "GET"
    )
      result = await store.listComments(
        itemId,
        actor._id,
        url.searchParams.get("cursor") || undefined
      );
    else if (
      resource === "posts" &&
      itemId &&
      action === "comments" &&
      method === "POST"
    )
      result = await store.addComment(
        actor._id,
        itemId,
        commentInput.parse(await request.json()).body
      );
    else if (
      resource === "comments" &&
      itemId &&
      !action &&
      method === "DELETE"
    )
      result = await store.deleteComment(actor._id, itemId);
    else if (resource === "saves" && itemId && !action && method === "DELETE")
      result = await store.deleteSave(actor._id, itemId);
    else if (resource === "users" && !itemId && method === "GET") {
      const limit = Number(url.searchParams.get("limit") || 50);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        throw new ApiError(400, "Invalid page size.");
      result = await store.listUsers(
        limit,
        actor._id,
        url.searchParams.get("search") || ""
      );
    } else if (resource === "users" && itemId && !action && method === "GET")
      result = await store.getProfile(itemId, actor._id);
    else if (resource === "users" && itemId && !action && method === "PATCH")
      result = await store.updateProfile(
        actor._id,
        itemId,
        await request.json()
      );
    else if (
      resource === "users" &&
      itemId &&
      action === "follow" &&
      method === "POST"
    )
      result = await store.setFollow(
        actor._id,
        itemId,
        followInput.parse(await request.json()).following
      );
    else if (
      resource === "users" &&
      itemId &&
      (action === "followers" || action === "following") &&
      method === "GET"
    )
      result = await store.listConnections(
        itemId,
        action,
        actor._id,
        url.searchParams.get("cursor") || undefined
      );
    else if (resource === "media" && !itemId && method === "POST")
      result = await store.prepareMedia(actor._id, await request.json());
    else if (
      resource === "media" &&
      itemId &&
      action === "complete" &&
      method === "POST"
    )
      result = await store.finalizeMedia(actor._id, itemId);
    else if (resource === "media" && itemId && !action && method === "DELETE")
      result = await store.removeUnusedMedia(itemId, actor._id, true);
    else if (resource === "trending" && !itemId && method === "GET")
      result = await store.trending();
    else throw new ApiError(404, "Not found.");
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof ApiError)
      return Response.json(
        { error: error.message },
        { status: error.status, headers }
      );
    if (error instanceof ZodError || error instanceof SyntaxError)
      return Response.json(
        {
          error:
            error instanceof ZodError
              ? error.issues[0]?.message || "Check your input."
              : "Invalid request.",
        },
        { status: 400, headers }
      );
    console.error(
      "Vibora API error",
      error instanceof Error ? error.name : "Unknown error"
    );
    return Response.json(
      { error: "We couldn't complete that request. Please try again." },
      { status: 503, headers }
    );
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
