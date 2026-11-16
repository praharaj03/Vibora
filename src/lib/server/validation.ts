import { z } from "zod";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");
export const postInput = z.object({
  caption: z.string().trim().min(5).max(2200),
  location: z.string().trim().min(1).max(1000),
  tags: z.array(z.string().trim().min(1).max(100)).max(20),
  imageId: objectId,
});
export const profileInput = z.object({
  name: z.string().trim().min(2).max(128),
  bio: z.string().max(2000),
  imageId: objectId.optional(),
});
export const likeInput = z.object({ liked: z.boolean() });

export function escapeSearch(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
