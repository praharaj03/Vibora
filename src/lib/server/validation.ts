import { z } from "zod";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");
export const postInput = z.object({
  caption: z.string().trim().min(1).max(2200),
  location: z.string().trim().max(120).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  imageId: z.union([objectId, z.literal("")]).optional(),
});
export const profileInput = z.object({
  name: z.string().trim().min(2).max(128),
  bio: z.string().max(500),
  imageId: objectId.optional(),
});
export const likeInput = z.object({ liked: z.boolean() });
export const followInput = z.object({ following: z.boolean() });
export const commentInput = z.object({
  body: z.string().trim().min(1).max(1000),
});
export const mediaInput = z.object({
  contentType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
  ]),
  size: z.number().int().positive().max(MAX_VIDEO_BYTES),
  purpose: z.enum(["post", "avatar"]).default("post"),
});
export function escapeSearch(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
