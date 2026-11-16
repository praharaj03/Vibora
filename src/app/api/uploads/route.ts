import {
  handleUploadPresigned,
  type HandleUploadPresignedBody,
} from "@vercel/blob/client";
import { issueSignedToken } from "@vercel/blob";
import { requireActor, sameOrigin, rateLimit } from "@/lib/server/auth";
import { ApiError } from "@/lib/server/errors";
import { id } from "@/lib/server/social";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { store, actor } = await requireActor();
    sameOrigin(request);
    await rateLimit(store, actor._id, "upload-token", 15);
    const body = (await request.json()) as HandleUploadPresignedBody;
    if (body.type !== "blob.generate-presigned-url")
      throw new ApiError(400, "Invalid upload request.");
    const result = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname, payload) => {
        const record = await store.media.findOne({
          _id: id(payload || ""),
          ownerId: actor._id,
          status: "pending",
        });
        if (!record || record.pathname !== pathname)
          throw new ApiError(403, "Upload not allowed.");
        const token = await issueSignedToken({
          pathname: record.pathname,
          operations: ["put"],
          allowedContentTypes: [record.contentType],
          maximumSizeInBytes: record.size,
          validUntil: Date.now() + 10 * 60000,
        });
        return {
          token,
          urlOptions: {
            access: "public",
            contentType: record.contentType,
            addRandomSuffix: false,
            allowOverwrite: false,
          },
        };
      },
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(
      "Media upload authorization failed",
      error instanceof Error ? error.name : "Unknown"
    );
    return Response.json(
      {
        error:
          error instanceof ApiError
            ? error.message
            : "Media upload is unavailable. Check the storage connection and try again.",
      },
      { status: error instanceof ApiError ? error.status : 503 }
    );
  }
}
